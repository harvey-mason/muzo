import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const AUTH_BASE = "https://secure.soundcloud.com";
const API_BASE = "https://api.soundcloud.com";

export const OAUTH_COOKIE = "muzo_sc_oauth";

export function soundcloudConfigured() {
  return Boolean(process.env.SOUNDCLOUD_CLIENT_ID && process.env.SOUNDCLOUD_CLIENT_SECRET);
}

function credentials() {
  const clientId = process.env.SOUNDCLOUD_CLIENT_ID;
  const clientSecret = process.env.SOUNDCLOUD_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("SoundCloud credentials are not set");
  return { clientId, clientSecret };
}

export function authorizeUrl(redirectUri: string, state: string, codeChallenge: string) {
  const url = new URL(`${AUTH_BASE}/authorize`);
  url.search = new URLSearchParams({
    client_id: credentials().clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  }).toString();
  return url.toString();
}

type TokenResponse = { access_token: string; refresh_token?: string; expires_in?: number };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  const { clientId, clientSecret } = credentials();
  const res = await fetch(`${AUTH_BASE}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }),
    cache: "no-store",
  });
  if (!res.ok) throw new SoundCloudError(`token request failed (${res.status})`, res.status);
  return res.json();
}

export function exchangeCode(code: string, codeVerifier: string, redirectUri: string) {
  return tokenRequest({ grant_type: "authorization_code", code, code_verifier: codeVerifier, redirect_uri: redirectUri });
}

function refreshTokens(refreshToken: string) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
}

export class SoundCloudError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function api<T>(path: string, accessToken: string): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  if (!url.startsWith(`${API_BASE}/`)) throw new Error("unexpected SoundCloud URL");
  const res = await fetch(url, {
    headers: { Authorization: `OAuth ${accessToken}`, Accept: "application/json; charset=utf-8" },
    cache: "no-store",
  });
  if (!res.ok) throw new SoundCloudError(`GET ${path} failed (${res.status})`, res.status);
  return res.json();
}

export type SoundCloudUser = { urn: string; username: string; permalink_url: string; avatar_url?: string; followers_count?: number };

type SoundCloudTrack = {
  urn: string;
  title: string;
  permalink_url: string;
  artwork_url: string | null;
  created_at: string;
  sharing?: string;
  playback_count?: number;
  favoritings_count?: number;
  reposts_count?: number;
  comment_count?: number;
};

export function getMe(accessToken: string) {
  return api<SoundCloudUser>("/me", accessToken);
}

const expiresAt = (t: TokenResponse) => new Date(Date.now() + (t.expires_in ?? 3600) * 1000).toISOString();

export async function saveTokens(admin: SupabaseClient, connectionId: string, t: TokenResponse) {
  const { error } = await admin.rpc("store_platform_tokens", {
    p_connection_id: connectionId,
    p_access_token: t.access_token,
    p_refresh_token: t.refresh_token ?? null,
    p_expires_at: expiresAt(t),
  });
  if (error) throw error;
}

// Returns a valid access token, refreshing (and storing the new single-use refresh token) when needed.
async function accessTokenFor(admin: SupabaseClient, connectionId: string): Promise<string> {
  const { data, error } = await admin.rpc("get_platform_tokens", { p_connection_id: connectionId }).single<{
    access_token: string | null;
    refresh_token: string | null;
    expires_at: string | null;
  }>();
  if (error || !data?.access_token) throw new SoundCloudError("no stored token", 401);

  const expiring = !data.expires_at || new Date(data.expires_at).getTime() < Date.now() + 5 * 60 * 1000;
  if (!expiring) return data.access_token;
  if (!data.refresh_token) throw new SoundCloudError("token expired and no refresh token", 401);

  const fresh = await refreshTokens(data.refresh_token);
  await saveTokens(admin, connectionId, fresh);
  return fresh.access_token;
}

// Pulls the artist's latest public tracks into content_items.
export async function syncSoundCloud(
  admin: SupabaseClient,
  connection: { id: string; artist_id: string },
): Promise<number> {
  try {
    const token = await accessTokenFor(admin, connection.id);
    const tracks: SoundCloudTrack[] = [];
    let next: string | null = "/me/tracks?limit=50&linked_partitioning=true";
    while (next && tracks.length < 100) {
      const page: { collection: SoundCloudTrack[]; next_href?: string | null } = await api(next, token);
      tracks.push(...page.collection);
      next = page.next_href ?? null;
    }

    const rows = tracks
      .filter((t) => (t.sharing ?? "public") === "public")
      .map((t) => ({
        artist_id: connection.artist_id,
        platform: "soundcloud",
        kind: "track",
        external_id: t.urn,
        title: t.title,
        url: t.permalink_url,
        thumbnail_url: t.artwork_url?.replace("-large.", "-t500x500.") ?? null,
        published_at: t.created_at,
        stats: {
          plays: t.playback_count ?? null,
          likes: t.favoritings_count ?? null,
          reposts: t.reposts_count ?? null,
          comments: t.comment_count ?? null,
        },
        synced_at: new Date().toISOString(),
      }));

    if (rows.length) {
      const { error } = await admin.from("content_items").upsert(rows, { onConflict: "artist_id,platform,external_id" });
      if (error) throw error;
    }
    await admin
      .from("platform_connections")
      .update({ last_synced_at: new Date().toISOString(), status: "ok" })
      .eq("id", connection.id);
    return rows.length;
  } catch (err) {
    const status = err instanceof SoundCloudError && err.status === 401 ? "needs_reauth" : "error";
    await admin.from("platform_connections").update({ status }).eq("id", connection.id);
    throw err;
  }
}
