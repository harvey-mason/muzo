// Mirrors the check constraint and reserved_slugs seed in supabase/migrations/0001_init.sql.
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "dashboard", "go", "login", "signup", "settings",
  "about", "pricing", "privacy", "terms", "help", "support", "blog", "muzo",
]);

export function isValidArtistSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.has(slug);
}
