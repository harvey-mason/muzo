"use client";

import { useState, type ReactNode } from "react";
import type { Embed } from "@/lib/embeds";

const ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write";

function Frame({ embed }: { embed: Embed }) {
  return (
    <iframe
      title={embed.title}
      src={embed.src}
      allow={ALLOW}
      allowFullScreen
      className={`w-full rounded-xl border-0 ${embed.height === "video" ? "aspect-video" : ""}`}
      style={embed.height === "video" ? undefined : { height: embed.height }}
    />
  );
}

// A content row that turns into the platform's player when tapped.
export function PlayableRow({ embed, href, children }: { embed: Embed; href: string; children: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-card p-3">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-expanded={playing}
        aria-label={playing ? `Close ${embed.title}` : `Play ${embed.title}`}
        className="flex items-center gap-3 text-left"
      >
        {children}
        <span className="ml-auto flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
          {playing ? <CloseIcon /> : <PlayIcon />}
        </span>
      </button>
      {playing && (
        <>
          <Frame embed={embed} />
          <a href={href} target="_blank" rel="noopener noreferrer" className="self-end text-xs text-muted hover:text-foreground">
            Open on the platform ↗
          </a>
        </>
      )}
    </div>
  );
}

// A whole-profile player (SoundCloud, Spotify) that loads when tapped.
export function ProfilePlayer({ embed, label }: { embed: Embed; label: string }) {
  const [open, setOpen] = useState(false);
  if (open) return <Frame embed={embed} />;
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex items-center gap-3 rounded-xl bg-card p-3 text-left hover:ring-1 hover:ring-accent"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent">
        <PlayIcon />
      </span>
      <span className="font-medium">{label}</span>
    </button>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 stroke-current" fill="none" strokeWidth={2.5} strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
