import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { artistTag } from "@/lib/artists";
import { soundcloudConfigured, syncSoundCloud } from "@/lib/connectors/soundcloud";
import { getAdminSupabase } from "@/lib/supabase/admin";

// Called by Vercel Cron (see vercel.json). Refreshes connected platforms' content.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  if (!soundcloudConfigured()) return NextResponse.json({ synced: 0 });

  const admin = getAdminSupabase();
  const { data: connections } = await admin
    .from("platform_connections")
    .select("id, artist_id, artists(slug)")
    .eq("platform", "soundcloud")
    .eq("mode", "connect")
    .neq("status", "needs_reauth");

  let synced = 0;
  const failed: string[] = [];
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
