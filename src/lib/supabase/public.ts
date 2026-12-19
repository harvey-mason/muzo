import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Cookie-less client for public, cacheable reads (artist pages).
// Row-level security limits it to published artists.
let client: SupabaseClient | null = null;

export function getPublicSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key, { auth: { persistSession: false } });
  return client;
}
