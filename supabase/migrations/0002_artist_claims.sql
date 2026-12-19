-- Let signed-in artists claim a page and edit only safe columns.

-- Block reserved slugs at the database level too.
create or replace function public.reject_reserved_slug() returns trigger
language plpgsql as $$
begin
  if exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'slug_reserved' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger artists_reserved_slug before insert or update of slug on public.artists
  for each row execute function public.reject_reserved_slug();

-- One page per account for now.
create unique index artists_one_per_owner on public.artists (owner_id) where owner_id is not null;

create policy "users claim a page for themselves" on public.artists
  for insert to authenticated
  with check (owner_id = auth.uid() and verified = false);

-- Artists may edit styling and profile fields, but never verified, slug or owner.
revoke update on public.artists from authenticated, anon;
grant update (display_name, bio, published, theme_mode, accent_color, display_font,
              header_style, header_image_path, logo_path, lead_section)
  on public.artists to authenticated;
