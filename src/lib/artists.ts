import { cacheLife, cacheTag } from "next/cache";
import { DEMO_PAGE } from "./demo-data";
import { isPlatform } from "./platforms";
import { getPublicSupabase } from "./supabase/public";
import type { ArtistPage } from "./types";

export const artistTag = (slug: string) => `artist:${slug}`;

// Cached per slug. Sync jobs call revalidateTag(artistTag(slug)) after writing new content.
export async function getArtistPage(slug: string): Promise<ArtistPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(artistTag(slug));

  const supabase = getPublicSupabase();
  if (!supabase) return slug === DEMO_PAGE.artist.slug ? DEMO_PAGE : null;

  const { data: a } = await supabase
    .from("artists")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  if (!a) return slug === DEMO_PAGE.artist.slug ? DEMO_PAGE : null;

  const [links, content, gigs] = await Promise.all([
    supabase.from("artist_links").select("platform, url").eq("artist_id", a.id).order("position"),
    supabase.from("content_items").select("*").eq("artist_id", a.id).order("published_at", { ascending: false }).limit(24),
    supabase.from("gigs").select("*").eq("artist_id", a.id).gte("starts_at", new Date().toISOString()).order("starts_at").limit(20),
  ]);

  return {
    artist: {
      id: a.id,
      slug: a.slug,
      displayName: a.display_name,
      bio: a.bio,
      verified: a.verified,
      themeMode: a.theme_mode,
      accentColor: a.accent_color,
      headerStyle: a.header_style,
      headerImageUrl: null,
      logoUrl: null,
      leadSection: a.lead_section,
    },
    links: (links.data ?? []).filter((l) => isPlatform(l.platform)),
    content: (content.data ?? []).map((c) => ({
      id: c.id,
      platform: c.platform,
      kind: c.kind,
      title: c.title,
      url: c.url,
      thumbnailUrl: c.thumbnail_url,
      publishedAt: c.published_at,
      plays: typeof c.stats?.plays === "number" ? c.stats.plays : null,
    })),
    gigs: (gigs.data ?? []).map((g) => ({
      id: g.id,
      eventName: g.event_name,
      venue: g.venue,
      city: g.city,
      country: g.country,
      startsAt: g.starts_at,
      status: g.status,
      hasTickets: Boolean(g.ticket_url),
    })),
  };
}
