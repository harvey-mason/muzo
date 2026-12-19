import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, OAUTH_COOKIE, soundcloudConfigured } from "@/lib/connectors/soundcloud";
import { createPkce } from "@/lib/pkce";
import { getServerSupabase } from "@/lib/supabase/server";

// Starts "Connect SoundCloud": PKCE + state kept in a short-lived httpOnly cookie.
export async function GET(request: NextRequest) {
  const dashboard = new URL("/dashboard", request.url);
  const supabase = await getServerSupabase();
  if (!supabase || !soundcloudConfigured()) {
    dashboard.searchParams.set("error", "connect");
    return NextResponse.redirect(dashboard);
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(new URL("/login", request.url));
  const { data: artist } = await supabase.from("artists").select("id").eq("owner_id", auth.user.id).maybeSingle();
  if (!artist) return NextResponse.redirect(dashboard);

  const { verifier, challenge, state } = createPkce();
  const redirectUri = new URL("/api/connect/soundcloud/callback", request.url).toString();
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, verifier, artistId: artist.id }), {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    maxAge: 600,
    path: "/api/connect/soundcloud",
  });
  return NextResponse.redirect(authorizeUrl(redirectUri, state, challenge));
}
