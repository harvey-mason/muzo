import type { ArtistPage } from "./types";

// Fictional artist used when Supabase isn't configured, so muzo.so/demo always renders.
export const DEMO_PAGE: ArtistPage = {
  artist: {
    id: "demo",
    slug: "demo",
    displayName: "Nova Reyes",
    bio: "Melodic techno DJ and producer from Manchester. Resident at Warehouse Nights.",
    verified: true,
    themeMode: "dark",
    accentColor: "#7c5cff",
    headerStyle: "waveform",
    headerImageUrl: null,
    logoUrl: null,
    leadSection: "music",
  },
  links: [
    { platform: "soundcloud", url: "https://soundcloud.com" },
    { platform: "spotify", url: "https://open.spotify.com" },
    { platform: "instagram", url: "https://instagram.com" },
    { platform: "youtube", url: "https://youtube.com" },
    { platform: "resident_advisor", url: "https://ra.co" },
  ],
  content: [
    { id: "t1", platform: "soundcloud", kind: "track", title: "Afterglow (Extended Mix)", url: "https://soundcloud.com", thumbnailUrl: null, publishedAt: "2026-12-12T00:00:00Z" },
    { id: "m1", platform: "mixcloud", kind: "mix", title: "Warehouse Nights 014", url: "https://mixcloud.com", thumbnailUrl: null, publishedAt: "2026-12-05T00:00:00Z" },
    { id: "v1", platform: "youtube", kind: "video", title: "Live at The Depot", url: "https://youtube.com", thumbnailUrl: null, publishedAt: "2026-11-28T00:00:00Z" },
    { id: "p1", platform: "instagram", kind: "post", title: "Studio session this week", url: "https://instagram.com", thumbnailUrl: null, publishedAt: "2026-12-17T00:00:00Z" },
  ],
  gigs: [
    { id: "g1", eventName: "Warehouse Nights NYE", venue: "Depot Mayfield", city: "Manchester", country: "GB", startsAt: "2026-12-31T21:00:00Z", status: "on_sale", hasTickets: true },
    { id: "g2", eventName: "Night Shift", venue: "Printworks", city: "London", country: "GB", startsAt: "2027-01-24T22:00:00Z", status: "on_sale", hasTickets: true },
    { id: "g3", eventName: "Club Laut", venue: "Tresor", city: "Berlin", country: "DE", startsAt: "2027-02-14T23:00:00Z", status: "announced", hasTickets: false },
  ],
};
