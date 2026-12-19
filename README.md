# MUZO

One page for music artists: `muzo.so/<artist>`. Artists connect their platforms once and the page keeps itself up to date with their latest music, gigs, videos and posts.

## Stack

- **Next.js** (App Router, Cache Components) + TypeScript + Tailwind, hosted on **Vercel**
- **Supabase** (West EU, Ireland): Postgres, artist auth, storage, Vault for encrypted platform tokens
- Background sync jobs (Trigger.dev or Inngest, to be chosen) write platform content to the database; artist pages only read from the database and the cache
- **Resend** for email (later), **Stripe** for Premium and payouts (later phase)

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: without Supabase keys the app uses demo data
npm run dev
```

Open http://localhost:3000/demo to see the demo artist page.

## Database

The schema lives in `supabase/migrations/`. Run the files in order (`0001_init.sql`, `0002_artist_claims.sql`, `0003_artist_links.sql`, `0004_platform_tokens.sql`). Apply them with the Supabase CLI (`supabase db push`) or paste it into the SQL editor of the Supabase project.

## Layout

| Path | What it is |
| --- | --- |
| `src/app/[artist]/page.tsx` | Public artist page (mobile first, artist theme, fixed structure) |
| `src/app/go/gig/[id]/route.ts` | Ticket redirect: logs the click, forwards to the affiliate link |
| `src/lib/artists.ts` | Cached artist page loader, tagged `artist:<slug>` for revalidation |
| `src/lib/slugs.ts` | Slug rules and reserved names |
| `src/app/login`, `src/app/auth/confirm` | Email magic-link sign-in for artists |
| `src/app/dashboard` | Claim a page address and edit name, bio, theme, accent, lead section |
| `src/proxy.ts` | Refreshes the Supabase session and guards `/dashboard` |
| `src/lib/connectors/soundcloud.ts` | SoundCloud OAuth (PKCE), token refresh and track sync |
| `src/app/api/connect/soundcloud` | Connect flow and callback |
| `src/app/api/cron/sync` | Daily sync of connected platforms (Vercel Cron, needs `CRON_SECRET`) |
| `supabase/migrations/` | Database schema and row-level security |
