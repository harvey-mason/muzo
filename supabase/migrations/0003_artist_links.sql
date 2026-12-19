-- Public profile links shown as platform chips on an artist page.
-- Kept apart from platform_connections, which holds OAuth token references.

create table public.artist_links (
  artist_id  uuid not null references public.artists (id) on delete cascade,
  platform   text not null,
  url        text not null check (url ~ '^https://'),
  position   smallint not null default 0,
  created_at timestamptz not null default now(),
  primary key (artist_id, platform)
);

alter table public.artist_links enable row level security;

create policy "public reads links of published artists" on public.artist_links
  for select using (exists (select 1 from public.artists a
                            where a.id = artist_id and (a.published or a.owner_id = auth.uid())));

create policy "owner manages own links" on public.artist_links
  for all to authenticated
  using (exists (select 1 from public.artists a where a.id = artist_id and a.owner_id = auth.uid()))
  with check (exists (select 1 from public.artists a where a.id = artist_id and a.owner_id = auth.uid()));
