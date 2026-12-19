import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Mixcloud's read API is public: no sign-in or API key needed.
const API_BASE = "https://api.mixcloud.com";

type Cloudcast = {
  key: string;
  url: string;
  name: string;
  created_time: string;
  play_count?: number;
  favorite_count?: number;
  repost_count?: number;
  comment_count?: number;
  listener_count?: number;
  audio_length?: number;
  pictures?: Record<string, string>;
};

// "https://www.mixcloud.com/nova-reyes/" → "nova-reyes"
export function mixcloudUsername(profileUrl: string): string | null {
  try {
    const url = new URL(profileUrl);
    if (!/(^|\.)mixcloud\.com$/.test(url.hostname)) return null;
    const first = url.pathname.split("/").filter(Boolean)[0];
    return first && /^[\w.-]+$/.test(first) ? first : null;
  } catch {
    return null;
  }
}

export async function syncMixcloud(admin: SupabaseClient, artistId: string, profileUrl: string): Promise<number> {
  const username = mixcloudUsername(profileUrl);
  if (!username) return 0;

  const res = await fetch(`${API_BASE}/${encodeURIComponent(username)}/cloudcasts/?limit=30`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mixcloud fetch failed (${res.status})`);
  const body: { data?: Cloudcast[] } = await res.json();

  const rows = (body.data ?? []).map((c) => ({
    artist_id: artistId,
    platform: "mixcloud",
    kind: "mix",
    external_id: c.key,
    title: c.name,
    url: c.url,
    thumbnail_url: c.pictures?.["320wx320h"] ?? c.pictures?.large ?? null,
    published_at: c.created_time,
    stats: {
      plays: c.play_count ?? null,
      likes: c.favorite_count ?? null,
      reposts: c.repost_count ?? null,
      comments: c.comment_count ?? null,
      listeners: c.listener_count ?? null,
      seconds: c.audio_length ?? null,
    },
    synced_at: new Date().toISOString(),
  }));

  // Replace the artist's Mixcloud items so deleted or renamed accounts don't linger.
  await admin.from("content_items").delete().eq("artist_id", artistId).eq("platform", "mixcloud");
  if (rows.length) {
    const { error } = await admin.from("content_items").insert(rows);
    if (error) throw error;
  }
  return rows.length;
}

export async function clearMixcloud(admin: SupabaseClient, artistId: string) {
  await admin.from("content_items").delete().eq("artist_id", artistId).eq("platform", "mixcloud");
}
