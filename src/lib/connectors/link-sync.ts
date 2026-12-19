import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { syncMixcloud } from "./mixcloud";
import { syncYouTube } from "./youtube";

// Platforms whose public content we can pull from the artist's profile link alone.
export const LINK_SYNCERS = {
  mixcloud: syncMixcloud,
  youtube: syncYouTube,
} satisfies Record<string, (admin: SupabaseClient, artistId: string, url: string) => Promise<number>>;

export type LinkSyncPlatform = keyof typeof LINK_SYNCERS;

export const isLinkSyncPlatform = (p: string): p is LinkSyncPlatform => p in LINK_SYNCERS;

export async function clearLinkContent(admin: SupabaseClient, artistId: string, platform: LinkSyncPlatform) {
  await admin.from("content_items").delete().eq("artist_id", artistId).eq("platform", platform);
}
