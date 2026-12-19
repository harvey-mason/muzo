-- Store platform OAuth tokens encrypted in Supabase Vault.
-- Only the service role (server-side sync jobs and OAuth callbacks) can call these.

create extension if not exists supabase_vault with schema vault;

create or replace function public.store_platform_tokens(
  p_connection_id uuid,
  p_access_token text,
  p_refresh_token text,
  p_expires_at timestamptz
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.platform_connections%rowtype;
begin
  select * into c from public.platform_connections where id = p_connection_id for update;
  if not found then raise exception 'connection_not_found'; end if;

  if c.access_token_secret_id is null then
    c.access_token_secret_id := vault.create_secret(p_access_token, 'pc_access_' || p_connection_id);
  else
    perform vault.update_secret(c.access_token_secret_id, p_access_token);
  end if;

  if p_refresh_token is not null then
    if c.refresh_token_secret_id is null then
      c.refresh_token_secret_id := vault.create_secret(p_refresh_token, 'pc_refresh_' || p_connection_id);
    else
      perform vault.update_secret(c.refresh_token_secret_id, p_refresh_token);
    end if;
  end if;

  update public.platform_connections
     set access_token_secret_id = c.access_token_secret_id,
         refresh_token_secret_id = c.refresh_token_secret_id,
         token_expires_at = p_expires_at,
         status = 'ok'
   where id = p_connection_id;
end $$;

create or replace function public.get_platform_tokens(p_connection_id uuid)
returns table (access_token text, refresh_token text, expires_at timestamptz)
language sql security definer set search_path = '' as $$
  select a.decrypted_secret, r.decrypted_secret, c.token_expires_at
    from public.platform_connections c
    left join vault.decrypted_secrets a on a.id = c.access_token_secret_id
    left join vault.decrypted_secrets r on r.id = c.refresh_token_secret_id
   where c.id = p_connection_id;
$$;

create or replace function public.delete_platform_connection(p_connection_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.platform_connections%rowtype;
begin
  select * into c from public.platform_connections where id = p_connection_id;
  if not found then return; end if;
  delete from vault.secrets where id in (c.access_token_secret_id, c.refresh_token_secret_id);
  delete from public.content_items where artist_id = c.artist_id and platform = c.platform;
  delete from public.platform_connections where id = p_connection_id;
end $$;

revoke all on function public.store_platform_tokens(uuid, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.get_platform_tokens(uuid) from public, anon, authenticated;
revoke all on function public.delete_platform_connection(uuid) from public, anon, authenticated;
grant execute on function public.store_platform_tokens(uuid, text, text, timestamptz) to service_role;
grant execute on function public.get_platform_tokens(uuid) to service_role;
grant execute on function public.delete_platform_connection(uuid) to service_role;
