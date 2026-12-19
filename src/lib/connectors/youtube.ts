import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Public channel data via the YouTube Data API with an API key: no artist sign-in needed.
// Cost per sync is about 3 quota units (default allowance: 10,000 a day).
const API_BASE = "https://www.googleapis.com/youtube/v3";

export function youtubeConfigured() {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

async function api<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}/${path}`);
  url.search = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY ?? "" }).toString();
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`YouTube ${path} failed (${res.status})`);
  return res.json();
}

type ChannelList = { items?: { id: string; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[] };

// Supports youtube.com/@handle, /channel/UC…, and legacy /user/name links.
async function resolveChannel(profileUrl: string): Promise<{ id: string; uploads: string } | null> {
  let url: URL;
  try {
    url = new URL(profileUrl);
  } catch {
    return null;
  }
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let params: Record<string, string> | null = null;
  if (first?.startsWith("@")) params = { forHandle: first };
  else if (first === "channel" && second) params = { id: second };
  else if (first === "user" && second) params = { forUsername: second };
  if (!params) return null;

  const data = await api<ChannelList>("channels", { part: "contentDetails", ...params });
  const channel = data.items?.[0];
  const uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
  return channel && uploads ? { id: channel.id, uploads } : null;
}

type PlaylistItems = { items?: { contentDetails: { videoId: string } }[] };
type Videos = {
  items?: {
    id: string;
    snippet: { title: string; publishedAt: string; thumbnails?: Record<string, { url: string }> };
    statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  }[];
};

const num = (v?: string) => (v === undefined ? null : Number(v));

export async function syncYouTube(admin: SupabaseClient, artistId: string, profileUrl: string): Promise<number> {
  if (!youtubeConfigured()) return 0;
  const channel = await resolveChannel(profileUrl);
  if (!channel) return 0;

  const playlist = await api<PlaylistItems>("playlistItems", {
    part: "contentDetails",
    playlistId: channel.uploads,
    maxResults: "12",
  });
  const ids = (playlist.items ?? []).map((i) => i.contentDetails.videoId);
  const videos = ids.length ? await api<Videos>("videos", { part: "snippet,statistics", id: ids.join(",") }) : { items: [] };

  const rows = (videos.items ?? []).map((v) => ({
    artist_id: artistId,
    platform: "youtube",
    kind: "video",
    external_id: v.id,
    title: v.snippet.title,
    url: `https://www.youtube.com/watch?v=${v.id}`,
    thumbnail_url: v.snippet.thumbnails?.high?.url ?? v.snippet.thumbnails?.medium?.url ?? null,
    published_at: v.snippet.publishedAt,
    stats: {
      plays: num(v.statistics?.viewCount),
      likes: num(v.statistics?.likeCount),
      comments: num(v.statistics?.commentCount),
    },
    synced_at: new Date().toISOString(),
  }));

  await admin.from("content_items").delete().eq("artist_id", artistId).eq("platform", "youtube");
  if (rows.length) {
    const { error } = await admin.from("content_items").insert(rows);
    if (error) throw error;
  }
  return rows.length;
}
