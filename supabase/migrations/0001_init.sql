-- MUZO initial schema
-- Artist pages read only from these tables. Background sync jobs (service role)
-- write platform content here; pages never call platform APIs per visit.

create extension if not exists "pgcrypto";

-- Artists ---------------------------------------------------------------
create table public.artists (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references auth.users (id) on delete set null,
  slug          text not null unique
                check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  display_name  text not null,
  bio           text,
  verified      boolean not null default false,
  published     boolean not null default false,
  -- Theme: artist styles it, MUZO structures it.
  theme_mode    text not null default 'dark' check (theme_mode in ('light', 'dark')),
  accent_color  text not null default '#7c5cff' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  display_font  text not null default 'inter',
  header_style  text not null default 'waveform' check (header_style in ('waveform', 'image', 'solid')),
  header_image_path text,
  logo_path     text,
  lead_section  text not null default 'music' check (lead_section in ('music', 'gigs')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Names that can't be claimed as artist slugs (routes, brand, impersonation risk).
create table public.reserved_slugs (
  slug   text primary key,
  reason text
);

insert into public.reserved_slugs (slug, reason) values
  ('admin', 'route'), ('api', 'route'), ('app', 'route'), ('dashboard', 'route'),
  ('go', 'route'), ('login', 'route'), ('signup', 'route'), ('settings', 'route'),
  ('about', 'route'), ('pricing', 'route'), ('privacy', 'route'), ('terms', 'route'),
  ('help', 'route'), ('support', 'route'), ('blog', 'route'), ('muzo', 'brand');

-- Platform connections ------------------------------------------------------
-- OAuth tokens are stored encrypted via Supabase Vault; only the secret ids live here.
create table public.platform_connections (
  id               uuid primary key default gen_random_uuid(),
  artist_id        uuid not null references public.artists (id) on delete cascade,
  platform         text not null,          -- 'instagram', 'soundcloud', 'ticketmaster', ...
  mode             text not null check (mode in ('connect', 'lookup', 'link')),
  external_id      text,                   -- account / artist id on the platform
  url              text,                   -- public profile URL
  show_on_page     boolean not null default true,
  access_token_secret_id  uuid,            -- vault.secrets id
  refresh_token_secret_id uuid,            -- vault.secrets id
  token_expires_at timestamptz,
  status           text not null default 'ok' check (status in ('ok', 'needs_reauth', 'error')),
  last_synced_at   timestamptz,
  created_at       timestamptz not null default now(),
  unique (artist_id, platform)
);

-- Synced content (posts, tracks, videos, mixes) ---------------------------------
create table public.content_items (
  id            uuid primary key default gen_random_uuid(),
  artist_id     uuid not null references public.artists (id) on delete cascade,
  platform      text not null,
  kind          text not null check (kind in ('track', 'mix', 'video', 'post', 'release')),
  external_id   text not null,
  title         text,
  url           text not null,
  thumbnail_url text,
  embed_url     text,
  published_at  timestamptz,
  stats         jsonb not null default '{}'::jsonb,  -- likes, plays, etc. where the API allows
  synced_at     timestamptz not null default now(),
  unique (artist_id, platform, external_id)
);
create index content_items_artist_recent on public.content_items (artist_id, published_at desc);

-- Gigs ---------------------------------------------------------------------
create table public.gigs (
  id             uuid primary key default gen_random_uuid(),
  artist_id      uuid not null references public.artists (id) on delete cascade,
  source         text not null,            -- 'ticketmaster', 'skiddle', 'manual', ...
  external_id    text,
  event_name     text not null,
  venue          text,
  city           text,
  country        text,
  starts_at      timestamptz not null,
  ticket_url     text,                     -- affiliate URL; pages link via /go/<id>
  status         text not null default 'on_sale'
                 check (status in ('on_sale', 'sold_out', 'cancelled', 'announced')),
  synced_at      timestamptz not null default now(),
  unique (artist_id, source, external_id)
);
create index gigs_artist_upcoming on public.gigs (artist_id, starts_at);

-- Click tracking (powers Premium stats and affiliate proof) ------------------------
create table public.link_clicks (
  id          bigint generated always as identity primary key,
  artist_id   uuid not null references public.artists (id) on delete cascade,
  target_kind text not null check (target_kind in ('gig', 'platform', 'content')),
  target_id   uuid,
  referrer    text,
  country     text,
  clicked_at  timestamptz not null default now()
);
create index link_clicks_artist_time on public.link_clicks (artist_id, clicked_at desc);

-- Fan gig alerts (double opt-in, PECR) ------------------------------------------
create table public.gig_alert_subscribers (
  id             uuid primary key default gen_random_uuid(),
  artist_id      uuid not null references public.artists (id) on delete cascade,
  email          text not null,
  confirmed_at   timestamptz,
  unsubscribed_at timestamptz,
  consent_source text not null default 'artist_page',
  created_at     timestamptz not null default now(),
  unique (artist_id, email)
);

-- updated_at trigger ------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger artists_touch before update on public.artists
  for each row execute function public.touch_updated_at();

-- Row-level security ------------------------------------------------------------
alter table public.artists               enable row level security;
alter table public.reserved_slugs        enable row level security;
alter table public.platform_connections  enable row level security;
alter table public.content_items         enable row level security;
alter table public.gigs                  enable row level security;
alter table public.link_clicks           enable row level security;
alter table public.gig_alert_subscribers enable row level security;

-- Public can read published artist pages and their content.
create policy "public reads published artists" on public.artists
  for select using (published or owner_id = auth.uid());
create policy "owner updates own artist" on public.artists
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "public reads reserved slugs" on public.reserved_slugs
  for select using (true);

create policy "public reads content of published artists" on public.content_items
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and (a.published or a.owner_id = auth.uid())));
create policy "public reads gigs of published artists" on public.gigs
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and (a.published or a.owner_id = auth.uid())));

-- Connections: owner only (token secret ids never leave the server in practice).
create policy "owner reads own connections" on public.platform_connections
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and a.owner_id = auth.uid()));

-- Clicks and subscribers: written by the server (service role bypasses RLS);
-- artists can read their own.
create policy "owner reads own clicks" on public.link_clicks
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and a.owner_id = auth.uid()));
create policy "owner reads own subscribers" on public.gig_alert_subscribers
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and a.owner_id = auth.uid()));
