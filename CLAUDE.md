@AGENTS.md

# MUZO notes for Claude

- Artist pages must never call platform APIs per request. Read from Supabase via `getArtistPage` (cached, tagged `artist:<slug>`); sync jobs write data and call `revalidateTag`.
- Theme rule: the artist styles it (light/dark, accent, header, logo, lead section), MUZO structures it (section order, cards, fonts). Don't add per-artist layout options.
- Keep `src/lib/slugs.ts` in step with the `reserved_slugs` seed and slug check in the migrations.
- Platform tokens stay server-side, encrypted in Supabase Vault. Never select them into client components.
- Payments (Stripe) are deferred to a later phase.
