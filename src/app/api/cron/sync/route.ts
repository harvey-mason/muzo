import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { artistTag } from "@/lib/artists";
import { LINK_SYNCERS } from "@/lib/connectors/link-sync";
import { soundcloudConfigured, syncSoundCloud } from "@/lib/connectors/soundcloud";
import { getAdminSupabase } from "@/lib/supabase/admin";

// Called by Vercel Cron (see vercel.json). Refreshes connected platforms' content.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const admin = getAdminSupabase();
  let synced = 0;
  const failed: string[] = [];

  // Mixcloud and YouTube: public profiles, synced from the artist's link.
  const { data: syncLinks } = await admin
    .from("artist_links")
    .select("artist_id, platform, url, artists!inner(slug, published)")
    .in("platform", Object.keys(LINK_SYNCERS))
    .eq("artists.published", true);
  for (const l of syncLinks ?? []) {
    try {
      await LINK_SYNCERS[l.platform as keyof typeof LINK_SYNCERS](admin, l.artist_id, l.url);
      const slug = (l.artists as unknown as { slug: string } | null)?.slug;
      if (slug) revalidateTag(artistTag(slug), "max");
      synced++;
    } catch (err) {
      console.error(`${l.platform} sync failed`, l.artist_id, err);
      failed.push(l.artist_id);
    }
  }

  if (!soundcloudConfigured()) return NextResponse.json({ synced, failed: failed.length });

  const { data: connections } = await admin
    .from("platform_connections")
    .select("id, artist_id, artists(slug)")
    .eq("platform", "soundcloud")
    .eq("mode", "connect")
    .neq("status", "needs_reauth");

  for (const c of connections ?? []) {
    try {
      await syncSoundCloud(admin, c);
      const slug = (c.artists as unknown as { slug: string } | null)?.slug;
      if (slug) revalidateTag(artistTag(slug), "max");
      synced++;
    } catch (err) {
      console.error("sync failed", c.id, err);
      failed.push(c.id);
    }
  }
  return NextResponse.json({ synced, failed: failed.length });
}
