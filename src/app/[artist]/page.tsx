import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { getArtistPage } from "@/lib/artists";
import { readableTextOn } from "@/lib/color";
import { PLATFORM_LABELS } from "@/lib/platforms";
import { isValidArtistSlug } from "@/lib/slugs";
import { contentEmbed, profileEmbed } from "@/lib/embeds";
import { PlayableRow, ProfilePlayer } from "@/components/player";
import type { ContentItem, Gig } from "@/lib/types";

export async function generateStaticParams() {
  return [{ artist: "demo" }];
}

export async function generateMetadata(props: PageProps<"/[artist]">): Promise<Metadata> {
  const { artist: slug } = await props.params;
  const page = isValidArtistSlug(slug) ? await getArtistPage(slug) : null;
  if (!page) return {};
  return {
    title: `${page.artist.displayName} | MUZO`,
    description: page.artist.bio ?? `Music, gigs and more from ${page.artist.displayName}.`,
  };
}

export default async function ArtistPage(props: PageProps<"/[artist]">) {
  const { artist: slug } = await props.params;
  if (!isValidArtistSlug(slug)) notFound();
  const page = await getArtistPage(slug);
  if (!page) notFound();

  const { artist, links, content, gigs } = page;
  const nextGig = gigs.find((g) => g.status !== "cancelled");
  const music = content.filter((c) => ["track", "mix", "release"].includes(c.kind));
  const videos = content.filter((c) => c.kind === "video");
  // Whole-profile players from pasted links, for platforms whose tracks we don't sync.
  const profilePlayers = links
    .filter((l) => l.platform === "spotify" || (l.platform === "soundcloud" && !music.some((c) => c.platform === "soundcloud")))
    .map((l) => ({ link: l, embed: profileEmbed(l, artist.accentColor) }))
    .filter((p) => p.embed !== null);
  const posts = content.filter((c) => c.kind === "post");

  const sections = [
    {
      id: "music",
      label: "Music",
      node: (
        <div className="flex flex-col gap-3">
          {profilePlayers.map(({ link, embed }) => (
            <ProfilePlayer key={link.platform} embed={embed!} label={`Play ${artist.displayName} on ${PLATFORM_LABELS[link.platform]}`} />
          ))}
          <ContentList items={music} accent={artist.accentColor} empty={profilePlayers.length ? "" : "No music yet."} />
        </div>
      ),
    },
    { id: "gigs", label: "Gigs", node: <GigList gigs={gigs} /> },
    { id: "videos", label: "Videos", node: <ContentList items={videos} accent={artist.accentColor} empty="No videos yet." /> },
    { id: "posts", label: "Posts", node: <ContentList items={posts} accent={artist.accentColor} empty="No posts yet." /> },
  ];
  if (artist.leadSection === "gigs") sections.unshift(sections.splice(1, 1)[0]);

  const style = {
    "--accent": artist.accentColor,
    "--on-accent": readableTextOn(artist.accentColor),
  } as CSSProperties;

  return (
    <div data-theme={artist.themeMode} style={style} className="flex flex-1 flex-col bg-background text-foreground">
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16">
        <header className="relative -mx-4 mb-6 overflow-hidden px-4 pt-24 pb-6">
          <Waveform />
          <div className="relative flex items-end gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-accent text-3xl font-black text-on-accent">
              {artist.displayName.charAt(0)}
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">
                {artist.displayName}
                {artist.verified && (
                  <span className="ml-2 align-middle text-base text-accent" title="Verified artist">✓</span>
                )}
              </h1>
              {artist.bio && <p className="mt-1 text-sm text-muted">{artist.bio}</p>}
            </div>
          </div>
        </header>

        {nextGig && (
          <section aria-label="Next gig" className="mb-6 rounded-2xl bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Next gig</p>
            <GigRow gig={nextGig} />
          </section>
        )}

        <nav aria-label="Platforms" className="mb-6 flex flex-wrap gap-2">
          {links.map((l) => (
            <a
              key={l.platform}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-muted/30 px-3 py-1.5 text-sm font-medium hover:border-accent"
            >
              {PLATFORM_LABELS[l.platform] ?? l.platform}
            </a>
          ))}
        </nav>

        <nav aria-label="Sections" className="sticky top-0 z-10 -mx-4 mb-4 flex gap-1 bg-background/90 px-4 py-2 backdrop-blur">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-card">
              {s.label}
            </a>
          ))}
        </nav>

        {sections.map((s) => (
          <section key={s.id} id={s.id} className="mb-8 scroll-mt-16">
            <h2 className="mb-3 text-lg font-bold">{s.label}</h2>
            {s.node}
          </section>
        ))}

        <section aria-label="Gig alerts" className="rounded-2xl bg-card p-4">
          <h2 className="font-bold">Get gig alerts</h2>
          <p className="mb-3 text-sm text-muted">
            Hear first when {artist.displayName} announces a show near you.
          </p>
          {/* TODO: server action with double opt-in (gig_alert_subscribers) */}
          <form className="flex gap-2">
            <input
              type="email"
              required
              placeholder="you@example.com"
              aria-label="Email address"
              className="min-w-0 flex-1 rounded-full border border-muted/30 bg-background px-4 py-2 text-sm"
            />
            <button type="submit" disabled className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent opacity-60">
              Notify me
            </button>
          </form>
        </section>
      </main>

      <footer className="border-t border-muted/20 py-6 text-center text-sm text-muted">
        <Link href="/" className="font-semibold hover:text-foreground">Get your free MUZO page</Link>
        <p className="mt-2 text-xs">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          {" · "}
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
        </p>
      </footer>
    </div>
  );
}

function ContentList({ items, empty, accent }: { items: ContentItem[]; empty: string; accent: string }) {
  if (items.length === 0) return empty ? <p className="text-sm text-muted">{empty}</p> : null;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => {
        const embed = contentEmbed(item, accent);
        const summary = <ContentSummary item={item} />;
        return (
          <li key={item.id}>
            {embed ? (
              <PlayableRow embed={embed} href={item.url}>
                {summary}
              </PlayableRow>
            ) : (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-card p-3 hover:ring-1 hover:ring-accent"
              >
                {summary}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ContentSummary({ item }: { item: ContentItem }) {
  return (
    <>
      {item.thumbnailUrl ? (
        <Image src={item.thumbnailUrl} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="size-12 shrink-0 rounded-lg bg-accent/20" />
      )}
      <span className="min-w-0">
        <span className="block truncate font-medium">{item.title ?? "Untitled"}</span>
        <span className="block text-xs text-muted">
          {PLATFORM_LABELS[item.platform]}
          {item.publishedAt && ` · ${formatDate(item.publishedAt)}`}
          {typeof item.plays === "number" && ` · ${formatCount(item.plays)} plays`}
        </span>
      </span>
    </>
  );
}

function GigList({ gigs }: { gigs: Gig[] }) {
  if (gigs.length === 0) return <p className="text-sm text-muted">No upcoming gigs.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {gigs.map((g) => (
        <li key={g.id} className="rounded-xl bg-card p-3">
          <GigRow gig={g} />
        </li>
      ))}
    </ul>
  );
}

function GigRow({ gig }: { gig: Gig }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-accent">{formatDate(gig.startsAt)}</p>
        <p className="truncate font-medium">{gig.eventName}</p>
        <p className="truncate text-xs text-muted">{[gig.venue, gig.city].filter(Boolean).join(", ")}</p>
      </div>
      {gig.status === "sold_out" ? (
        <span className="shrink-0 text-sm font-semibold text-muted">Sold out</span>
      ) : gig.hasTickets ? (
        <a
          href={`/go/gig/${gig.id}`}
          rel="nofollow"
          className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent"
        >
          Tickets
        </a>
      ) : (
        <span className="shrink-0 text-sm text-muted">Tickets soon</span>
      )}
    </div>
  );
}

function Waveform() {
  const bars = Array.from({ length: 48 }, (_, i) => 20 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 80);
  return (
    <div aria-hidden className="absolute inset-x-0 top-0 flex h-28 items-end gap-[3px] px-4 opacity-30">
      {bars.map((h, i) => (
        <div key={i} className="flex-1 rounded-full bg-accent" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

function formatCount(n: number) {
  return new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London" }).format(new Date(iso));
}
