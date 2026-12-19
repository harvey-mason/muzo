import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { artistTag } from "@/lib/artists";
import { exchangeCode, getMe, OAUTH_COOKIE, saveTokens, syncSoundCloud } from "@/lib/connectors/soundcloud";
import { PLATFORM_ORDER } from "@/lib/platforms";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const done = (query: string) => NextResponse.redirect(new URL(`/dashboard?${query}#connections`, request.url));
  const cookieStore = await cookies();
  const raw = cookieStore.get(OAUTH_COOKIE)?.value;
  cookieStore.delete({ name: OAUTH_COOKIE, path: "/api/connect/soundcloud" });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  let saved: { state: string; verifier: string; artistId: string } | null = null;
  try {
    saved = raw ? JSON.parse(raw) : null;
  } catch {
    saved = null;
  }
  if (!code || !saved || params.get("state") !== saved.state) return done("error=connect");

  // The signed-in artist must still own the page this connection is for.
  const supabase = await getServerSupabase();
  const { data: auth } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const { data: artist } = supabase && auth.user
    ? await supabase.from("artists").select("id, slug").eq("id", saved.artistId).eq("owner_id", auth.user.id).maybeSingle()
    : { data: null };
  if (!artist) return done("error=connect");

  try {
    const redirectUri = new URL("/api/connect/soundcloud/callback", request.url).toString();
    const tokens = await exchangeCode(code, saved.verifier, redirectUri);
    const me = await getMe(tokens.access_token);
    const admin = getAdminSupabase();

    const { data: connection, error } = await admin
      .from("platform_connections")
      .upsert(
        { artist_id: artist.id, platform: "soundcloud", mode: "connect", external_id: me.urn, url: me.permalink_url },
        { onConflict: "artist_id,platform" },
      )
      .select("id, artist_id")
      .single();
    if (error || !connection) throw error ?? new Error("connection upsert failed");

    await saveTokens(admin, connection.id, tokens);
    await admin.from("artist_links").upsert({
      artist_id: artist.id,
      platform: "soundcloud",
      url: me.permalink_url,
      position: PLATFORM_ORDER.indexOf("soundcloud"),
    });
    await syncSoundCloud(admin, connection);
    revalidateTag(artistTag(artist.slug), { expire: 0 });
    return done("connected=soundcloud");
  } catch (err) {
    console.error("SoundCloud connect failed", err);
    return done("error=connect");
  }
}
