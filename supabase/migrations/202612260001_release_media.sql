alter table public.xmcgame_entries
 add column cover_url text check (cover_url is null or (length(cover_url) <= 1500 and cover_url ~ '^https://[^[:space:]@]+$')),
 add column download_url text check (download_url is null or (length(download_url) <= 1500 and download_url ~ '^https://[^[:space:]@]+$')),
 add column browser_path text check (browser_path is null or browser_path = 'play/pearl-tank/');
alter table public.xmcgame_entries drop constraint patch_requires_reward;
alter table public.xmcgame_entries add constraint patch_requires_reward check (kind <> 'patch' or requires_ad or download_url is not null);
alter table public.xmcgame_entries add constraint gated_files_private check (not requires_ad or download_url is null);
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
 if v_download is not null and v_ad then raise exception 'Public downloads cannot require gated ads'; end if;
 if v_id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid then
  if v_kind<>'game' or v_ad or p_data->>'slug'<>'paper-moon' then raise exception 'Built-in game identity is fixed'; end if;
 elsif v_published and nullif(p_path,'') is null and v_download is null and v_browser is null then raise exception 'Published entries require a private storage object'; end if;
 insert into public.xmcgame_entries as e(id,kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published,cover_url,download_url)
 values(v_id,v_kind,p_data->>'slug',p_data->>'title',coalesce(p_data->>'game_title',''),p_data->>'description',coalesce(p_data->>'instructions',''),
  coalesce(p_data->>'game_version',''),coalesce(p_data->>'version',''),coalesce(p_data->>'platform','multi'),v_ad,v_published,v_cover,v_download)
 on conflict(id) do update set kind=excluded.kind,slug=excluded.slug,title=excluded.title,game_title=excluded.game_title,description=excluded.description,
  instructions=excluded.instructions,game_version=excluded.game_version,version=excluded.version,platform=excluded.platform,requires_ad=excluded.requires_ad,published=excluded.published,cover_url=excluded.cover_url,download_url=excluded.download_url,updated_at=pg_catalog.now();
 if nullif(p_path,'') is null then delete from xmcgame_private.vault where entry_id=v_id;
 else insert into xmcgame_private.vault values(v_id,p_path) on conflict(entry_id) do update set object_path=excluded.object_path; end if;
 return v_id;
end $$;
revoke all on function public.xmcgame_admin_save(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.xmcgame_admin_save(uuid,jsonb,text) to authenticated;


insert into public.xmcgame_entries(kind,slug,title,description,instructions,version,platform,published,browser_path)
values('game','pearl-tank','حوض اللؤلؤ | Pearl Tank','حوض أسماك بأسلوب البكسل. اعتنِ بسمكة الفايتر، اجمع اللؤلؤ، افتح ألوانًا جديدة واستكشف نظام التزاوج والعناية بالحوض.','في نسخة ويندوز، فك ضغط الملف ثم شغّل Pearl Tank.exe. في نسخة المتصفح يمكنك اللعب مباشرة. اضغط الماء للإطعام، واسحب أو استخدم الأسهم للقيادة.','1.2','multi',true,'play/pearl-tank/')
on conflict(slug) do nothing;
insert into public.xmcgame_entries(kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published)
values('patch','hellraiser-revival-ar','تعريب Hellraiser: Revival','Clive Barker’s Hellraiser: Revival','تعريب عربي من XMcGame للعبة الرعب والمغامرات. متوافق مع إصدار 1.3.0.','فك ضغط الأرشيف في مجلد اللعبة الرئيسي مع الحفاظ على بنية Hellraiser/Content/Paks. احتفظ بنسخة احتياطية من ملفات اللعبة قبل التركيب.','1.3.0','1.3.0','windows',true,false)
on conflict(slug) do nothing;
