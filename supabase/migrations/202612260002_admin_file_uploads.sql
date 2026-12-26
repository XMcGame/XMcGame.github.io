insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('xmcgame-public-downloads','xmcgame-public-downloads',true,52428800,array['application/zip','application/octet-stream','application/json','image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy xmcgame_public_release_admin_insert on storage.objects for insert to authenticated with check (bucket_id='xmcgame-public-downloads' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));
create policy xmcgame_public_release_admin_select on storage.objects for select to authenticated using(bucket_id='xmcgame-public-downloads' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));
create policy xmcgame_public_release_admin_delete on storage.objects for delete to authenticated using(bucket_id='xmcgame-public-downloads' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));

create policy xmcgame_private_games_admin_insert on storage.objects for insert to authenticated with check(bucket_id='xmcgame-releases' and name like 'browser-games/%/index.html' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));
create policy xmcgame_private_games_admin_select on storage.objects for select to authenticated using(bucket_id='xmcgame-releases' and name like 'browser-games/%/index.html' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));
create policy xmcgame_private_games_admin_delete on storage.objects for delete to authenticated using(bucket_id='xmcgame-releases' and name like 'browser-games/%/index.html' and exists(select 1 from public.xmcgame_admins where user_id=(select auth.uid())));

create or replace function public.xmcgame_observe(p_entry uuid,p_browser uuid,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_kind='view' or (p_kind='play' and p_entry='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid and exists(select 1 from public.xmcgame_entries where id=p_entry and kind='game' and published and not requires_ad))
 or (p_kind='download' and exists(select 1 from public.xmcgame_entries where id=p_entry and published and download_url is not null and not requires_ad))
 then return xmcgame_private.record_observation(p_entry,p_browser,p_kind); end if;
 return false;
end $$;

create function public.xmcgame_admin_delete(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.xmcgame_admins where user_id=auth.uid()) then raise exception 'Not authorized'; end if;
 if p_id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid then raise exception 'Use unpublish for the built-in game'; end if;
 delete from public.xmcgame_entries where id=p_id;
 return found;
end $$;
revoke all on function public.xmcgame_admin_delete(uuid) from public,anon,authenticated;
grant execute on function public.xmcgame_admin_delete(uuid) to authenticated;

alter table public.xmcgame_entries add constraint games_browser_only check(kind<>'game' or download_url is null);
alter table public.xmcgame_entries add constraint browser_path_game_only check(browser_path is null or kind='game');
create or replace function public.xmcgame_admin_save(p_id uuid,p_data jsonb,p_path text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 v_id uuid:=coalesce(p_id,pg_catalog.gen_random_uuid());
 v_kind text:=p_data->>'kind';
 v_download text:=nullif(btrim(p_data->>'download_url'),'');
 v_cover text:=nullif(btrim(p_data->>'cover_url'),'');
 v_browser text;
 v_ad boolean:=coalesce((p_data->>'requires_ad')::boolean,false) or (v_kind='patch' and v_download is null);
 v_published boolean:=coalesce((p_data->>'published')::boolean,false);
begin
 if auth.uid() is null or not exists(select 1 from public.xmcgame_admins where user_id=auth.uid()) then raise exception 'Not authorized'; end if;
 if p_id is not null and not exists(select 1 from public.xmcgame_entries where id=p_id) then raise exception 'Entry not found'; end if;
 select browser_path into v_browser from public.xmcgame_entries where id=v_id;
 if v_kind='game' and v_download is not null then raise exception 'Browser games cannot have downloadable archives'; end if;
 if v_download is not null and v_ad then raise exception 'Public downloads cannot require gated ads'; end if;
 if v_id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid then
  if v_kind<>'game' or v_ad or p_data->>'slug'<>'paper-moon' then raise exception 'Built-in game identity is fixed'; end if;
 elsif v_published and nullif(p_path,'') is null and v_download is null and v_browser is null then raise exception 'Published entries require a storage object'; end if;
 if v_kind<>'game' or nullif(p_path,'') is not null then v_browser:=null; end if;
 insert into public.xmcgame_entries as e(id,kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published,cover_url,download_url,browser_path)
 values(v_id,v_kind,p_data->>'slug',p_data->>'title',coalesce(p_data->>'game_title',''),p_data->>'description',coalesce(p_data->>'instructions',''),coalesce(p_data->>'game_version',''),coalesce(p_data->>'version',''),coalesce(p_data->>'platform','multi'),v_ad,v_published,v_cover,v_download,v_browser)
 on conflict(id) do update set kind=excluded.kind,slug=excluded.slug,title=excluded.title,game_title=excluded.game_title,description=excluded.description,instructions=excluded.instructions,game_version=excluded.game_version,version=excluded.version,platform=excluded.platform,requires_ad=excluded.requires_ad,published=excluded.published,cover_url=excluded.cover_url,download_url=excluded.download_url,browser_path=excluded.browser_path,updated_at=pg_catalog.now();
 if nullif(p_path,'') is null then delete from xmcgame_private.vault where entry_id=v_id;
 else insert into xmcgame_private.vault values(v_id,p_path) on conflict(entry_id) do update set object_path=excluded.object_path;end if;
 return v_id;
end $$;
revoke all on function public.xmcgame_admin_save(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.xmcgame_admin_save(uuid,jsonb,text) to authenticated;

