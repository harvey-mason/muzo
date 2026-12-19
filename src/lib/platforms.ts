import type { Platform } from "./types";

type PlatformInfo = { label: string; hosts: string[]; placeholder: string };

// Order here is the order chips appear on artist pages and in the dashboard.
export const PLATFORMS: Record<Platform, PlatformInfo> = {
  soundcloud: { label: "SoundCloud", hosts: ["soundcloud.com", "on.soundcloud.com"], placeholder: "https://soundcloud.com/yourname" },
  spotify: { label: "Spotify", hosts: ["open.spotify.com", "spotify.link"], placeholder: "https://open.spotify.com/artist/…" },
  apple_music: { label: "Apple Music", hosts: ["music.apple.com"], placeholder: "https://music.apple.com/gb/artist/…" },
  beatport: { label: "Beatport", hosts: ["beatport.com"], placeholder: "https://www.beatport.com/artist/…" },
  mixcloud: { label: "Mixcloud", hosts: ["mixcloud.com"], placeholder: "https://www.mixcloud.com/yourname" },
  youtube: { label: "YouTube", hosts: ["youtube.com", "youtu.be"], placeholder: "https://www.youtube.com/@yourchannel" },
  instagram: { label: "Instagram", hosts: ["instagram.com"], placeholder: "https://www.instagram.com/yourname" },
  tiktok: { label: "TikTok", hosts: ["tiktok.com"], placeholder: "https://www.tiktok.com/@yourname" },
  facebook: { label: "Facebook", hosts: ["facebook.com", "fb.com"], placeholder: "https://www.facebook.com/yourname" },
  resident_advisor: { label: "Resident Advisor", hosts: ["ra.co"], placeholder: "https://ra.co/dj/yourname" },
  linkedin: { label: "LinkedIn", hosts: ["linkedin.com"], placeholder: "https://www.linkedin.com/in/yourname" },
  snapchat: { label: "Snapchat", hosts: ["snapchat.com"], placeholder: "https://www.snapchat.com/add/yourname" },
  website: { label: "Website", hosts: [], placeholder: "https://yourname.com" },
};

export const PLATFORM_ORDER = Object.keys(PLATFORMS) as Platform[];

export const PLATFORM_LABELS = Object.fromEntries(
  PLATFORM_ORDER.map((p) => [p, PLATFORMS[p].label]),
) as Record<Platform, string>;

export function isPlatform(value: string): value is Platform {
  return value in PLATFORMS;
}

// Returns a cleaned https URL if it belongs to the platform, otherwise null.
// Stops artist chips pointing somewhere other than the platform they claim to be.
export function normaliseLink(platform: Platform, raw: string): string | null {
  let input = raw.trim();
  if (!input) return null;
  if (!/^https?:\/\//i.test(input)) input = `https://${input}`;
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const { hosts } = PLATFORMS[platform];
  if (hosts.length && !hosts.some((h) => host === h || host.endsWith(`.${h}`))) return null;
  return url.toString();
}
