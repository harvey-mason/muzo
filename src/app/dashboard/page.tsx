import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerSupabase } from "@/lib/supabase/server";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";
import { soundcloudConfigured } from "@/lib/connectors/soundcloud";
import { claimPage, disconnectPlatform, signOut, updateLinks, updatePage } from "./actions";

export const metadata: Metadata = { title: "Dashboard | MUZO" };

const ERRORS: Record<string, string> = {
  taken: "That name is already taken. Try another.",
  invalid: "Check the details and try again. Names use lowercase letters, numbers and dashes.",
  links: "Some links don't look right. Each one needs to be a link to that platform.",
  connect: "We couldn't connect that account. Please try again.",
};

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-12">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Dashboard searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const supabase = await getServerSupabase();
  if (!supabase) redirect("/login");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { error, saved, bad } = await searchParams;
  const badLinks = new Set(typeof bad === "string" ? bad.split(",") : []);
  const errorText = typeof error === "string" ? ERRORS[error] : undefined;
  const { data: artist } = await supabase
    .from("artists")
    .select("id, slug, display_name, bio, theme_mode, accent_color, lead_section, published, verified")
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  const { data: linkRows } = artist
    ? await supabase.from("artist_links").select("platform, url").eq("artist_id", artist.id)
    : { data: [] };
  const links = new Map((linkRows ?? []).map((l) => [l.platform, l.url]));
  const { data: connectionRows } = artist
    ? await supabase.from("platform_connections").select("platform, url, status, last_synced_at").eq("artist_id", artist.id)
    : { data: [] };
  const soundcloud = (connectionRows ?? []).find((c) => c.platform === "soundcloud");
  const { connected } = await searchParams;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black tracking-tight">Your MUZO page</h1>
        <form action={signOut}>
          <button className="text-sm text-muted hover:text-foreground">Sign out</button>
        </form>
      </div>

      {errorText && <p className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{errorText}</p>}
      {saved === "1" && <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600">Saved.</p>}

      {!artist ? (
        <form action={claimPage} className="flex flex-col gap-4">
          <p className="text-muted">Claim your page address. You can&apos;t change it later.</p>
          <Field label="Artist name" name="display_name" required />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Page address
            <div className="flex items-center rounded-full border border-muted/30 px-4">
              <span className="text-muted">muzo.so/</span>
              <input
                name="slug"
                required
                pattern="[a-z0-9](?:[a-z0-9\-]{0,38}[a-z0-9])?"
                className="min-w-0 flex-1 bg-transparent py-3 outline-none"
              />
            </div>
          </label>
          <Submit>Claim my page</Submit>
        </form>
      ) : (
        <form action={updatePage} className="flex flex-col gap-4">
          <p className="text-sm">
            Your page:{" "}
            <Link href={`/${artist.slug}`} className="font-semibold underline">
              muzo.so/{artist.slug}
            </Link>
            {!artist.published && <span className="text-muted"> (not public yet)</span>}
          </p>
          <Field label="Artist name" name="display_name" defaultValue={artist.display_name} required />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Bio
            <textarea
              name="bio"
              defaultValue={artist.bio ?? ""}
              rows={3}
              maxLength={280}
              className="rounded-2xl border border-muted/30 bg-background px-4 py-3"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <Select label="Theme" name="theme_mode" value={artist.theme_mode} options={[["dark", "Dark"], ["light", "Light"]]} />
            <label className="flex flex-col gap-1 text-sm font-medium">
              Accent
              <input type="color" name="accent_color" defaultValue={artist.accent_color} className="h-11 w-full rounded-full" />
            </label>
            <Select label="Show first" name="lead_section" value={artist.lead_section} options={[["music", "Music"], ["gigs", "Gigs"]]} />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="published" defaultChecked={artist.published} />
            Make my page public
          </label>
          <Submit>Save</Submit>
        </form>
      )}

      {artist && (
        <section id="connections" className="flex scroll-mt-8 flex-col gap-4">
          <div>
            <h2 className="text-xl font-bold">Connected accounts</h2>
            <p className="text-sm text-muted">
              Connect an account and your latest releases appear on your page automatically.
              Mixcloud and YouTube work from your profile links below, with no sign-in needed.
            </p>
          </div>
          {connected === "soundcloud" && (
            <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600">SoundCloud connected. Your tracks are on your page.</p>
          )}
          {saved === "disconnected" && <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600">Disconnected.</p>}
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4">
            <div>
              <p className="font-semibold">SoundCloud</p>
              <p className="text-xs text-muted">
                {!soundcloud
                  ? "Show your latest tracks and play counts."
                  : soundcloud.status === "needs_reauth"
                    ? "Connection expired. Reconnect to keep your tracks up to date."
                    : `Connected${soundcloud.last_synced_at ? ` · updated ${new Date(soundcloud.last_synced_at).toLocaleDateString("en-GB")}` : ""}`}
              </p>
            </div>
            {soundcloud && soundcloud.status !== "needs_reauth" ? (
              <form action={disconnectPlatform}>
                <input type="hidden" name="platform" value="soundcloud" />
                <button className="text-sm text-muted hover:text-foreground">Disconnect</button>
              </form>
            ) : soundcloudConfigured() ? (
              <form action="/api/connect/soundcloud" method="get">
                <button className="rounded-full bg-[#ff5500] px-4 py-2 text-sm font-semibold text-white">
                  {soundcloud ? "Reconnect" : "Connect"}
                </button>
              </form>
            ) : (
              <span className="max-w-40 text-right text-xs text-muted">Add your SoundCloud link below to show your player</span>
            )}
          </div>
        </section>
      )}

      {artist && (
        <form id="links" action={updateLinks} className="flex flex-col gap-4 scroll-mt-8">
          <div>
            <h2 className="text-xl font-bold">Your platforms</h2>
            <p className="text-sm text-muted">
              Paste a link to each profile you want on your page. Leave a box empty to hide it.
            </p>
          </div>
          {saved === "links" && <p className="rounded-xl bg-green-500/10 p-3 text-sm text-green-600">Links saved.</p>}
          {PLATFORM_ORDER.map((platform) => (
            <label key={platform} className="flex flex-col gap-1 text-sm font-medium">
              {PLATFORMS[platform].label}
              <input
                name={`link_${platform}`}
                type="text"
                inputMode="url"
                defaultValue={links.get(platform) ?? ""}
                placeholder={PLATFORMS[platform].placeholder}
                aria-invalid={badLinks.has(platform) || undefined}
                className={`rounded-full border bg-background px-4 py-3 ${badLinks.has(platform) ? "border-red-500" : "border-muted/30"}`}
              />
              {badLinks.has(platform) && (
                <span className="text-xs text-red-500">This doesn&apos;t look like a {PLATFORMS[platform].label} link.</span>
              )}
            </label>
          ))}
          <Submit>Save links</Submit>
        </form>
      )}
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input {...props} className="rounded-full border border-muted/30 bg-background px-4 py-3" />
    </label>
  );
}

function Select({ label, name, value, options }: { label: string; name: string; value: string; options: [string, string][] }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <select name={name} defaultValue={value} className="h-11 rounded-full border border-muted/30 bg-background px-3">
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function Submit({ children }: { children: React.ReactNode }) {
  return (
    <button type="submit" className="rounded-full bg-foreground px-4 py-3 font-semibold text-background">
      {children}
    </button>
  );
}
