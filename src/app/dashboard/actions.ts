"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { artistTag } from "@/lib/artists";
import { isValidArtistSlug } from "@/lib/slugs";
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

export async function signOut() {
  const supabase = await getServerSupabase();
  await supabase?.auth.signOut();
  redirect("/login");
}
