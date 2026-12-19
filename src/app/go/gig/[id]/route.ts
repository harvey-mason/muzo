import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

// Logs a ticket click, then forwards to the gig's affiliate ticket URL.
export async function GET(request: Request, ctx: RouteContext<"/go/gig/[id]">) {
  const { id } = await ctx.params;
  const home = new URL("/", request.url);
  if (!UUID.test(id) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.redirect(home);

  const supabase = getAdminSupabase();
  const { data: gig } = await supabase.from("gigs").select("artist_id, ticket_url").eq("id", id).maybeSingle();
  if (!gig?.ticket_url) return NextResponse.redirect(home);

  await supabase.from("link_clicks").insert({
    artist_id: gig.artist_id,
    target_kind: "gig",
    target_id: id,
    referrer: request.headers.get("referer"),
    country: request.headers.get("x-vercel-ip-country"),
  });

  return NextResponse.redirect(gig.ticket_url, 302);
}
