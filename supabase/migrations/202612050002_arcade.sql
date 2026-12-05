begin;
create schema if not exists xmcgame_private;
revoke all on schema xmcgame_private from public, anon, authenticated;

create table public.xmcgame_entries (
 id uuid primary key default gen_random_uuid(),
 kind text not null check(kind in ('game','patch')),
 slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{1,78}$'),
 title text not null check(length(btrim(title)) between 1 and 140),
 game_title text not null default '' check(length(game_title)<=140),
 description text not null default '' check(length(btrim(description)) between 1 and 2500),
 instructions text not null default '' check(length(instructions)<=4000),
 game_version text not null default '' check(length(game_version)<=80),
 version text not null default '' check(length(version)<=80),
 platform text not null default 'multi' check(platform in ('multi','windows','linux','macos')),
 requires_ad boolean not null default false,
 published boolean not null default false,
 updated_at timestamptz not null default now(),
 views bigint not null default 0 check(views>=0),
 plays bigint not null default 0 check(plays>=0),
 downloads bigint not null default 0 check(downloads>=0),
 comments bigint not null default 0 check(comments>=0),
 constraint patch_requires_reward check(kind<>'patch' or requires_ad),
 constraint published_patch_metadata check(not published or kind<>'patch' or (btrim(game_title)<>'' and btrim(game_version)<>''))
);
create index xmcgame_entries_catalog on public.xmcgame_entries(kind,updated_at desc,id) where published;
alter table public.xmcgame_entries enable row level security;
revoke all on public.xmcgame_entries from public,anon,authenticated;
grant select on public.xmcgame_entries to anon,authenticated;
create policy visible_arcade_entries on public.xmcgame_entries for select to anon,authenticated using(published);
create policy admin_reads_arcade_entries on public.xmcgame_entries for select to authenticated
 using(exists(select 1 from public.xmcgame_admins a where a.user_id=(select auth.uid())));

create table xmcgame_private.vault (
 entry_id uuid primary key references public.xmcgame_entries on delete cascade,
 object_path text not null check(length(object_path) between 3 and 700 and object_path ~ '^[a-zA-Z0-9][a-zA-Z0-9 _./-]+$' and object_path not like '%..%')
);
create table xmcgame_private.observations (
 entry_id uuid not null references public.xmcgame_entries on delete cascade,
 browser uuid not null,
 kind text not null check(kind in ('view','play','download')),
 bucket_day date not null,
 primary key(entry_id,browser,kind,bucket_day)
);
create table xmcgame_private.tickets(
 id uuid primary key default gen_random_uuid(),
 entry_id uuid not null references public.xmcgame_entries on delete cascade,
 browser uuid not null,
 expires timestamptz not null default now()+interval '20 minutes',
 granted boolean not null default false,
 provider_event text unique check(provider_event is null or length(provider_event) between 1 and 180)
);
create index xmcgame_tickets_browser on xmcgame_private.tickets(browser,expires);
alter table xmcgame_private.vault enable row level security;
alter table xmcgame_private.observations enable row level security;
alter table xmcgame_private.tickets enable row level security;

create table public.xmcgame_comments(
 id uuid primary key default gen_random_uuid(),
 entry_id uuid not null references public.xmcgame_entries on delete cascade,
 author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 nickname text not null check(length(btrim(nickname)) between 1 and 50),
 body text not null check(length(btrim(body)) between 3 and 800),
 status text not null default 'pending' check(status in ('pending','approved','hidden')),
 created_at timestamptz not null default now()
);
create index xmcgame_comments_public on public.xmcgame_comments(entry_id,created_at desc) where status='approved';
create index xmcgame_comments_pending on public.xmcgame_comments(created_at,id) where status='pending';
alter table public.xmcgame_comments enable row level security;
revoke all on public.xmcgame_comments from public,anon,authenticated;
grant select(id,entry_id,nickname,body,status,created_at) on public.xmcgame_comments to anon,authenticated;
grant insert(entry_id,nickname,body) on public.xmcgame_comments to authenticated;
grant update(status) on public.xmcgame_comments to authenticated;
create policy public_reads_approved_comments on public.xmcgame_comments for select to anon,authenticated
 using(status='approved' and exists(select 1 from public.xmcgame_entries e where e.id=entry_id and e.published));
create policy admin_reads_all_comments on public.xmcgame_comments for select to authenticated
 using(exists(select 1 from public.xmcgame_admins a where a.user_id=(select auth.uid())));
create policy member_submits_for_review on public.xmcgame_comments for insert to authenticated
 with check(author_id=(select auth.uid()) and status='pending' and not coalesce((select auth.jwt()->>'is_anonymous')='true',false)
  and exists(select 1 from public.xmcgame_entries e where e.id=entry_id and e.published));
create policy admin_moderates_comments on public.xmcgame_comments for update to authenticated
 using(exists(select 1 from public.xmcgame_admins a where a.user_id=(select auth.uid())))
 with check(exists(select 1 from public.xmcgame_admins a where a.user_id=(select auth.uid())));

create function xmcgame_private.refresh_comment_count() returns trigger language plpgsql
 security definer set search_path='' as $$
declare v_entry uuid;
begin
 v_entry:=case when tg_op='DELETE' then old.entry_id else new.entry_id end;
 perform 1 from public.xmcgame_entries where id=v_entry for update;
 update public.xmcgame_entries set comments=(select count(*) from public.xmcgame_comments where entry_id=v_entry and status='approved') where id=v_entry;
 return null;
end $$;
revoke all on function xmcgame_private.refresh_comment_count() from public,anon,authenticated;
create trigger refresh_arcade_comment_count after update of status or delete on public.xmcgame_comments
 for each row execute function xmcgame_private.refresh_comment_count();

create function xmcgame_private.limit_comment_rate() returns trigger language plpgsql
 security definer set search_path='' as $$
begin
 if new.author_id is null or new.author_id is distinct from auth.uid() then raise exception 'Not authorized'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.author_id::text,8231));
 if exists(select 1 from public.xmcgame_comments where author_id=new.author_id and created_at>pg_catalog.now()-interval '20 seconds') then
  raise exception 'Please wait before posting again';
 end if;
 return new;
end $$;
revoke all on function xmcgame_private.limit_comment_rate() from public,anon,authenticated;
create trigger limit_arcade_comments before insert on public.xmcgame_comments for each row execute function xmcgame_private.limit_comment_rate();
create index xmcgame_comment_author_recent on public.xmcgame_comments(author_id,created_at desc);

create function xmcgame_private.record_observation(p_entry uuid,p_browser uuid,p_kind text) returns boolean
 language plpgsql security definer set search_path='' as $$
declare v_bucket date;
begin
 if p_browser is null or p_kind not in ('view','play','download') then return false; end if;
 if not exists(select 1 from public.xmcgame_entries where id=p_entry and published) then return false; end if;
 v_bucket:=case when p_kind='view' then (pg_catalog.now() at time zone 'UTC')::date else date '2000-01-01' end;
 insert into xmcgame_private.observations values(p_entry,p_browser,p_kind,v_bucket) on conflict do nothing;
 if not found then return false; end if;
 update public.xmcgame_entries set
  views=views+(case when p_kind='view' then 1 else 0 end),
  plays=plays+(case when p_kind='play' then 1 else 0 end),
  downloads=downloads+(case when p_kind='download' then 1 else 0 end)
  where id=p_entry;
 return true;
end $$;
revoke all on function xmcgame_private.record_observation(uuid,uuid,text) from public,anon,authenticated;

create function public.xmcgame_observe(p_entry uuid,p_browser uuid,p_kind text) returns boolean
 language plpgsql security definer set search_path='' as $$
begin
 if p_kind='view' or (p_kind='play' and p_entry='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid
  and exists(select 1 from public.xmcgame_entries where id=p_entry and kind='game' and published and not requires_ad)) then
  return xmcgame_private.record_observation(p_entry,p_browser,p_kind);
 end if;
 return false;
end $$;
revoke all on function public.xmcgame_observe(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.xmcgame_observe(uuid,uuid,text) to anon,authenticated;

create function public.xmcgame_admin_path(p_entry uuid) returns text
 language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.xmcgame_admins where user_id=auth.uid()) then raise exception 'Not authorized'; end if;
 return (select object_path from xmcgame_private.vault where entry_id=p_entry);
end $$;
revoke all on function public.xmcgame_admin_path(uuid) from public,anon,authenticated;
grant execute on function public.xmcgame_admin_path(uuid) to authenticated;

create function public.xmcgame_admin_save(p_id uuid,p_data jsonb,p_path text) returns uuid
 language plpgsql security definer set search_path='' as $$
declare
 v_id uuid:=coalesce(p_id,pg_catalog.gen_random_uuid());
 v_kind text:=p_data->>'kind';
 v_ad boolean:=coalesce((p_data->>'requires_ad')::boolean,false) or v_kind='patch';
 v_published boolean:=coalesce((p_data->>'published')::boolean,false);
begin
 if auth.uid() is null or not exists(select 1 from public.xmcgame_admins where user_id=auth.uid()) then raise exception 'Not authorized'; end if;
 if p_id is not null and not exists(select 1 from public.xmcgame_entries where id=p_id) then raise exception 'Entry not found'; end if;
 if v_id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid then
  if v_kind<>'game' or v_ad or p_data->>'slug'<>'paper-moon' then raise exception 'Built-in game identity is fixed'; end if;
 elsif v_published and nullif(p_path,'') is null then raise exception 'Published entries require a private storage object'; end if;
 insert into public.xmcgame_entries as e(id,kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published)
 values(v_id,v_kind,p_data->>'slug',p_data->>'title',coalesce(p_data->>'game_title',''),p_data->>'description',coalesce(p_data->>'instructions',''),
  coalesce(p_data->>'game_version',''),coalesce(p_data->>'version',''),coalesce(p_data->>'platform','multi'),v_ad,v_published)
 on conflict(id) do update set kind=excluded.kind,slug=excluded.slug,title=excluded.title,game_title=excluded.game_title,description=excluded.description,
  instructions=excluded.instructions,game_version=excluded.game_version,version=excluded.version,platform=excluded.platform,requires_ad=excluded.requires_ad,published=excluded.published,updated_at=pg_catalog.now();
 if nullif(p_path,'') is null then delete from xmcgame_private.vault where entry_id=v_id;
 else insert into xmcgame_private.vault values(v_id,p_path) on conflict(entry_id) do update set object_path=excluded.object_path; end if;
 return v_id;
end $$;
revoke all on function public.xmcgame_admin_save(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.xmcgame_admin_save(uuid,jsonb,text) to authenticated;

create function public.xmcgame_ticket_prepare(p_entry uuid,p_browser uuid) returns jsonb
 language plpgsql security definer set search_path='' as $$
declare v_entry public.xmcgame_entries; v_ticket uuid;
begin
 select * into v_entry from public.xmcgame_entries where id=p_entry and published;
 if not found or not exists(select 1 from xmcgame_private.vault where entry_id=p_entry) then return null; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_browser::text,8177));
 if (select count(*) from xmcgame_private.tickets where browser=p_browser and expires>pg_catalog.now())>=10 then raise exception 'Too many active requests'; end if;
 insert into xmcgame_private.tickets(entry_id,browser,granted) values(p_entry,p_browser,not v_entry.requires_ad) returning id into v_ticket;
 return jsonb_build_object('ticket',v_ticket,'requiresAd',v_entry.requires_ad);
end $$;
create function public.xmcgame_ticket_reward(p_ticket uuid,p_event text) returns boolean
 language plpgsql security definer set search_path='' as $$
begin
 update xmcgame_private.tickets set granted=true,provider_event=p_event where id=p_ticket and not granted and expires>pg_catalog.now()
  and exists(select 1 from public.xmcgame_entries e where e.id=entry_id and e.published and e.requires_ad);
 return found;
exception when unique_violation then return false;
end $$;
create function public.xmcgame_ticket_claim(p_ticket uuid,p_browser uuid) returns jsonb
 language sql security definer set search_path='' as $$
 select jsonb_build_object('entry',e.id,'kind',e.kind,'path',v.object_path)
 from xmcgame_private.tickets t join public.xmcgame_entries e on e.id=t.entry_id
 join xmcgame_private.vault v on v.entry_id=e.id
 where t.id=p_ticket and t.browser=p_browser and t.expires>pg_catalog.now() and t.granted and e.published
$$;
create function public.xmcgame_ticket_record(p_ticket uuid,p_browser uuid,p_kind text) returns boolean
 language plpgsql security definer set search_path='' as $$
declare v_access jsonb;
begin
 v_access:=public.xmcgame_ticket_claim(p_ticket,p_browser);
 if v_access is null or not ((p_kind='play' and v_access->>'kind'='game') or (p_kind='download' and v_access->>'kind'='patch')) then return false; end if;
 return xmcgame_private.record_observation((v_access->>'entry')::uuid,p_browser,p_kind);
end $$;
revoke all on function public.xmcgame_ticket_prepare(uuid,uuid),public.xmcgame_ticket_reward(uuid,text),
 public.xmcgame_ticket_claim(uuid,uuid),public.xmcgame_ticket_record(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.xmcgame_ticket_prepare(uuid,uuid),public.xmcgame_ticket_reward(uuid,text),
 public.xmcgame_ticket_claim(uuid,uuid),public.xmcgame_ticket_record(uuid,uuid,text) to service_role;

insert into public.xmcgame_entries(id,kind,slug,title,description,instructions,published)
 values('70c072e6-dd96-41d5-8f32-fc71bcaeb998','game','paper-moon','قمر الورق',
 'لعبة جري وقفز قصيرة من XMcGame. اجمع 12 نجمة قبل انتهاء العرض وتفاد الصناديق.',
 'ابدأ الجولة ثم استخدم المسافة أو السهم لأعلى أو زر القفز. يمكنك اللعب دون حساب أو إعلان.',true);
commit;
