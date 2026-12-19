export type Platform =
  | "soundcloud" | "spotify" | "apple_music" | "beatport" | "mixcloud"
  | "youtube" | "instagram" | "tiktok" | "facebook" | "linkedin"
  | "snapchat" | "resident_advisor" | "website";

export type Artist = {
  id: string;
  slug: string;
  displayName: string;
  bio: string | null;
  verified: boolean;
  themeMode: "light" | "dark";
  accentColor: string;
  headerStyle: "waveform" | "image" | "solid";
  headerImageUrl: string | null;
  logoUrl: string | null;
  leadSection: "music" | "gigs";
};

export type PlatformLink = { platform: Platform; url: string };

export type ContentItem = {
  id: string;
  platform: Platform;
  kind: "track" | "mix" | "video" | "post" | "release";
  title: string | null;
  url: string;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  plays?: number | null;
};

export type Gig = {
  id: string;
  eventName: string;
  venue: string | null;
  city: string | null;
  country: string | null;
  startsAt: string;
  status: "on_sale" | "sold_out" | "cancelled" | "announced";
  hasTickets: boolean;
};

export type ArtistPage = {
  artist: Artist;
  links: PlatformLink[];
  content: ContentItem[];
  gigs: Gig[];
};
