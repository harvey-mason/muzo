"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase/server";

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await getServerSupabase();
  if (!supabase) redirect("/login?error=config");
  if (!email) redirect("/login?error=send");

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (await headers()).get("origin") ?? "";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) {
    console.error("magic link send failed", error.status, error.code, error.message);
    const limited = error.status === 429 || error.code === "over_email_send_rate_limit";
    redirect(`/login?error=${limited ? "rate" : "send"}`);
  }
  redirect("/login?sent=1");
}
