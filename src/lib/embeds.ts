import type { ContentItem, PlatformLink } from "./types";

// Players for content that can be played on the MUZO page itself.
// Iframes only load when a fan taps play, so pages stay fast and no
// third-party cookies are set before the fan chooses to play something.

export type Embed = { src: string; height: number | "video"; title: string };

const accentParam = (accent: string) => accent.replace("#", "");

function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    return u.searchParams.get("v");
  } catch {
    return null;
  }
}

export function contentEmbed(item: ContentItem, accent: string): Embed | null {
  const title = item.title ?? "Player";
  switch (item.platform) {
    case "youtube": {
      const id = youtubeId(item.url);
      if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
      return {
        src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
        height: "video",
        title,
      };
    }
    case "soundcloud":
      if (safePath(item.url).length < 2) return null;
      return {
        src: `https://w.soundcloud.com/player/?${new URLSearchParams({
          url: item.url,
          color: accentParam(accent),
          auto_play: "true",
          show_comments: "false",
          show_reposts: "false",
          visual: "false",
        })}`,
        height: 166,
        title,
      };
    case "mixcloud": {
      const feed = safePath(item.url);
      if (feed.length < 2) return null;
      return {
        src: `https://player-widget.mixcloud.com/widget/iframe/?${new URLSearchParams({
          feed,
          autoplay: "1",
          hide_cover: "1",
          hide_artwork: "1",
        })}`,
        height: 120,
        title,
      };
    }
    default:
      return null;
  }
}

// Whole-profile players built from a pasted link, for platforms we don't sync.
export function profileEmbed(link: PlatformLink, accent: string): Embed | null {
  if (link.platform === "soundcloud") {
    return {
      src: `https://w.soundcloud.com/player/?${new URLSearchParams({
        url: link.url,
        color: accentParam(accent),
        auto_play: "true",
        show_comments: "false",
        show_reposts: "false",
        visual: "false",
      })}`,
      height: 380,
      title: "SoundCloud",
    };
  }
  if (link.platform === "spotify") {
    const m = /^\/(?:intl-[a-z-]+\/)?(artist|album|track|playlist)\/([A-Za-z0-9]{10,40})/.exec(
      safePath(link.url),
    );
    if (!m) return null;
    return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, height: 352, title: "Spotify" };
  }
  return null;
}

function safePath(url: string) {
  try {
    return new URL(url).pathname;
  } catch {
    return "";
  }
}
