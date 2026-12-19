"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { artistTag } from "@/lib/artists";
import { normaliseLink, PLATFORM_ORDER } from "@/lib/platforms";
import { isValidArtistSlug } from "@/lib/slugs";
import { clearMixcloud, syncMixcloud } from "@/lib/connectors/mixcloud";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await getServerSupabase();
  if (!supabase) redirect("/login");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
}

export async function claimPage(formData: FormData) {
  const { supabase, user } = await requireUser();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (!isValidArtistSlug(slug) || !displayName) redirect("/dashboard?error=invalid");

  const { error } = await supabase
    .from("artists")
    .insert({ owner_id: user.id, slug, display_name: displayName });
  if (error) redirect(`/dashboard?error=${error.code === "23505" ? "taken" : "invalid"}`);
  redirect("/dashboard");
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export async function updatePage(formData: FormData) {
  const { supabase, user } = await requireUser();
  const accent = String(formData.get("accent_color") ?? "");
  const update = {
    display_name: String(formData.get("display_name") ?? "").trim(),
    bio: String(formData.get("bio") ?? "").trim() || null,
    theme_mode: formData.get("theme_mode") === "light" ? "light" : "dark",
    accent_color: HEX.test(accent) ? accent : "#7c5cff",
    lead_section: formData.get("lead_section") === "gigs" ? "gigs" : "music",
    published: formData.get("published") === "on",
  };
  if (!update.display_name) redirect("/dashboard?error=invalid");

  const { data } = await supabase
    .from("artists")
    .update(update)
    .eq("owner_id", user.id)
    .select("slug")
    .single();
  if (data) updateTag(artistTag(data.slug));
  redirect("/dashboard?saved=1");
}

export async function updateLinks(formData: FormData) {
  const { supabase, user } = await requireUser();
  const { data: artist } = await supabase
    .from("artists")
    .select("id, slug")
    .eq("owner_id", user.id)
    .single();
  if (!artist) redirect("/dashboard");

  const keep: { artist_id: string; platform: string; url: string; position: number }[] = [];
  const remove: string[] = [];
  const invalid: string[] = [];
  PLATFORM_ORDER.forEach((platform, position) => {
    const raw = String(formData.get(`link_${platform}`) ?? "").trim();
    if (!raw) return remove.push(platform);
    const url = normaliseLink(platform, raw);
    if (url) keep.push({ artist_id: artist.id, platform, url, position });
    else invalid.push(platform);
  });
  if (invalid.length) redirect(`/dashboard?error=links&bad=${invalid.join(",")}#links`);

  if (keep.length) await supabase.from("artist_links").upsert(keep);
  if (remove.length) {
    await supabase.from("artist_links").delete().eq("artist_id", artist.id).in("platform", remove);
  }

  // Mixcloud needs no sign-in: pull mixes straight from the profile link.
  const mixcloud = keep.find((l) => l.platform === "mixcloud");
  const admin = getAdminSupabase();
  try {
    if (mixcloud) await syncMixcloud(admin, artist.id, mixcloud.url);
    else if (remove.includes("mixcloud")) await clearMixcloud(admin, artist.id);
  } catch (err) {
    console.error("Mixcloud sync failed", err);
  }
  updateTag(artistTag(artist.slug));
  redirect("/dashboard?saved=links#links");
}

export async function disconnectPlatform(formData: FormData) {
  const { supabase, user } = await requireUser();
  const platform = String(formData.get("platform") ?? "");
  // Row-level security only returns connections on the signed-in artist's own page.
  const { data: connection } = await supabase
    .from("platform_connections")
    .select("id, artists!inner(slug, owner_id)")
    .eq("platform", platform)
    .eq("artists.owner_id", user.id)
    .maybeSingle();
  if (!connection) redirect("/dashboard#connections");

  await getAdminSupabase().rpc("delete_platform_connection", { p_connection_id: connection.id });
  const slug = (connection.artists as unknown as { slug: string }).slug;
  updateTag(artistTag(slug));
  redirect("/dashboard?saved=disconnected#connections");
}

export async function signOut() {
  const supabase = await getServerSupabase();
  await supabase?.auth.signOut();
  redirect("/login");
}
