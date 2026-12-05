begin;
-- Membership is granted from the trusted Supabase SQL editor, never by the browser.
create table public.xmcgame_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.xmcgame_admins enable row level security;
revoke all on public.xmcgame_admins from public, anon, authenticated;
grant select on public.xmcgame_admins to authenticated;
create policy admin_can_read_own_membership on public.xmcgame_admins
  for select to authenticated using (user_id = (select auth.uid()));

create table public.xmcgame_patches (
  id uuid primary key default gen_random_uuid(),
  game_title text not null check (char_length(btrim(game_title)) between 1 and 140),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  game_version text not null check (char_length(btrim(game_version)) between 1 and 80),
  patch_version text not null check (char_length(btrim(patch_version)) between 1 and 80),
  platform text not null check (platform in ('windows','linux','macos','multi')),
  description text not null check (char_length(btrim(description)) between 1 and 2500),
  instructions text not null default '' check (char_length(instructions) <= 4000),
  download_size text not null default '' check (char_length(download_size) <= 50),
  download_url text check (download_url is null or
    (char_length(download_url) <= 1500 and download_url ~ '^https://[^[:space:]@]+$')),
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  search_text text generated always as (game_title || ' ' || title) stored,
  constraint published_requires_download check (not published or download_url is not null)
);
create index xmcgame_patches_recent_idx on public.xmcgame_patches (updated_at desc, id);
create index xmcgame_published_recent_idx on public.xmcgame_patches (updated_at desc, id) where published;

create function public.xmcgame_stamp_update() returns trigger
  language plpgsql security invoker set search_path = pg_catalog as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.xmcgame_stamp_update() from public, anon, authenticated;
create trigger stamp_update before update on public.xmcgame_patches
  for each row execute function public.xmcgame_stamp_update();

alter table public.xmcgame_patches enable row level security;
revoke all on public.xmcgame_patches from public, anon, authenticated;
grant select on public.xmcgame_patches to anon, authenticated;
grant insert (game_title,title,game_version,patch_version,platform,description,instructions,download_size,download_url,published)
  on public.xmcgame_patches to authenticated;
grant update (game_title,title,game_version,patch_version,platform,description,instructions,download_size,download_url,published)
  on public.xmcgame_patches to authenticated;

create policy published_visible on public.xmcgame_patches for select to anon, authenticated using (published);
create policy admin_reads_drafts on public.xmcgame_patches for select to authenticated
  using (exists(select 1 from public.xmcgame_admins a where a.user_id = (select auth.uid())));
create policy admin_creates on public.xmcgame_patches for insert to authenticated
  with check (exists(select 1 from public.xmcgame_admins a where a.user_id = (select auth.uid())));
create policy admin_updates on public.xmcgame_patches for update to authenticated
  using (exists(select 1 from public.xmcgame_admins a where a.user_id = (select auth.uid())))
  with check (exists(select 1 from public.xmcgame_admins a where a.user_id = (select auth.uid())));
commit;
