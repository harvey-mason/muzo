import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getServerSupabase } from "@/lib/supabase/server";

// Landing point for magic-link emails. Supports both PKCE codes and token hashes.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const supabase = await getServerSupabase();
  const fail = NextResponse.redirect(new URL("/login?error=link", request.url));
  if (!supabase) return fail;

  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing token") };

  if (error) console.error("magic link confirm failed", error.message);
  return error ? fail : NextResponse.redirect(new URL("/dashboard", request.url));
}
