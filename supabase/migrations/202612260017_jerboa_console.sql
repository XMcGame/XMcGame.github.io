create table xmcgame_private.jb_staff(uid uuid primary key references auth.users on delete cascade, role text not null check(role in ('mod','admin')),off boolean default false,made timestamptz default now());
create table xmcgame_private.jb_control(id boolean primary key default true check(id),cfg jsonb not null default '{}',words jsonb not null default '{"block":[],"allow":[],"own":[]}');
insert into xmcgame_private.jb_control default values;
create table xmcgame_private.jb_audit(id bigint generated always as identity primary key,at timestamptz default now(),actor text,act text,uid bigint,name text,data jsonb);
create table xmcgame_private.jb_archive(f text primary key,at timestamptz default now(),body jsonb);
create table xmcgame_private.jb_chatlog(id bigint generated always as identity primary key,at timestamptz default now(),uid bigint,name text,room text,x text,raw text);
create table xmcgame_private.jb_blocks(id bigint generated always as identity primary key,kind text,val text,until_at timestamptz,why text,actor text,uid bigint);
alter table xmcgame_private.jb_players add column note text default '',add column muted_until timestamptz,add column ban_until timestamptz,add column reason text,add column netaddr text,add column device text,add column pending_img text,add column approved_img text,add column submitted bigint;
alter table xmcgame_private.jb_player_reports add column resolution text;
create function xmcgame_private.jb_snapshot() returns void language plpgsql set search_path='' as $$
begin
 insert into xmcgame_private.jb_archive(f,body) values('jerboa-'||to_char(clock_timestamp(),'YYYYMMDD-HH24MISS-MS')||'.json',jsonb_build_object(
 'players',(select jsonb_agg(to_jsonb(p)-'netaddr'-'device') from xmcgame_private.jb_players p),
 'matches',(select jsonb_agg(m) from xmcgame_private.jb_matches m),
 'awards',(select jsonb_agg(a) from xmcgame_private.jb_awards a),
 'reports',(select jsonb_agg(r) from xmcgame_private.jb_player_reports r),
 'settings',(select to_jsonb(c) from xmcgame_private.jb_control c)));
 delete from xmcgame_private.jb_archive where f in (select f from xmcgame_private.jb_archive order by at desc offset 7);
end $$;
create function public.jerboa_console(action text,q jsonb default '{}') returns jsonb language plpgsql security definer set search_path=pg_catalog,xmcgame_private as $$
declare
 actor_id uuid:=auth.uid(); tier int; actor_name text; target bigint; person jb_players; op text:=q->>'do'; cfg0 jsonb; result jsonb:='{}'; staff_id uuid;
 expiry timestamptz; newxp int; txt text:=left(coalesce(q->>'x',q->>'why',''),300); temp_pass text;
begin
 if actor_id is null then raise exception 'auth'; end if;
 if exists(select 1 from public.xmcgame_admins where user_id=actor_id) then tier:=3; actor_name:='XMcGame';
 else select case when s.role='admin' then 2 else 1 end,m.username into tier,actor_name from jb_staff s join member_accounts m on m.user_id=s.uid where s.uid=actor_id and not s.off;end if;
 if tier is null then raise exception 'auth';end if;
 if action='state' then return jsonb_build_object('name','شغب اليرابيع','me',jsonb_build_object('id',actor_id,'name',actor_name,'lv',tier,'role',case tier when 3 then 'owner' when 2 then 'admin' else 'mod' end));end if;
 if action in ('admins','adminadd','adminset','backup','backups','download') and tier<3 then raise exception 'perm';end if;
 if action in ('wordset','conf','confset','say','log','banadd','bandel') and tier<2 then raise exception 'perm';end if;
 select cfg into cfg0 from jb_control;
 if action='badge' then return jsonb_build_object('on',(select count(*) from jb_players where seen_at>now()-interval '35 seconds'),'rooms',(select count(*) from jb_rooms),'rep',(select count(*) from jb_player_reports where reviewed_at is null),'pic',(select count(*) from jb_players where pending_img is not null));end if;
 if action in ('dash','players','player','bans','pics','rooms','reports','wordscan') then
 select jsonb_build_object('P',coalesce(jsonb_agg(jb_profile(p)||jsonb_build_object('id',p.id,'seen',extract(epoch from p.seen_at)*1000,'ban',case when p.banned then coalesce(extract(epoch from p.ban_until)*1000,8640000000000000) else 0 end,'mute',coalesce(extract(epoch from p.muted_until)*1000,0),'banwhy',p.reason,'mutewhy',p.reason,'note',p.note,'room',(select room_code from jb_members where player_id=p.id),'ip',case when tier>=2 then p.netaddr end,'dev',case when tier>=2 then p.device end,'pend',(p.pending_img is not null)::int,'nextimg',case when action='pics' then p.pending_img end,'at',p.submitted,'curimg',case when action in ('player','pics') then p.approved_img end,'quits',0) order by p.id),'[]')) into result from jb_players p;
 if action='rooms' then return result||jsonb_build_object('L',coalesce((select jsonb_agg(jb_view(r)||jsonb_build_object('map',r.rules->>'map','mode',r.rules->>'mode','made',extract(epoch from updated_at)*1000)) from jb_rooms r),'[]'));end if;
 if action in ('reports','player') then result:=result||jsonb_build_object('reports',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'uid',subject_id,'by',reporter_id,'byn',a.name,'pn',b.name,'why',r.reason,'txt',detail,'res',resolution,'at',extract(epoch from r.created_at)*1000,'st',(reviewed_at is not null)::int) order by r.id desc) from jb_player_reports r left join jb_players a on a.id=r.reporter_id left join jb_players b on b.id=r.subject_id),'[]'));end if;
 if action in ('dash','player') then result:=result||jsonb_build_object('matches',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'st',m.status,'at',extract(epoch from m.started_at)*1000,'ids',(select jsonb_agg(v->>'id') from jsonb_array_elements(m.participants)v),'res',m.result)) from jb_matches m),'[]'),'db',pg_database_size(current_database()),'maint',cfg0->'maint');end if;
 if action='bans' then result:=result||jsonb_build_object('L',coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('until',extract(epoch from b.until_at)*1000,'by',actor)) from jb_blocks b where until_at>now()),'[]'));end if;
 if action='wordscan' then result:=result||jsonb_build_object('words',(select words from jb_control));end if;
 if action not in ('dash','player') then return result;end if;
 end if;
 if action in ('chat','player') then
 result:=result||jsonb_build_object('chat',coalesce((select jsonb_agg(v) from (select id,uid,name,room,x,raw,extract(epoch from at)*1000 as at from jb_chatlog c where (action<>'player' or uid=(q->>'id')::bigint) and id<coalesce((q->>'before')::bigint,9223372036854775807) and concat_ws(' ',x,raw,name,room) ilike '%'||coalesce(q->>'q','')||'%' and (coalesce(q->>'hit','0') not in ('1','true') or raw is not null) order by id desc limit 100)v),'[]'));
 if action='chat' then return result;end if;end if;
 if action in ('dash','log','player') then
 return result||jsonb_build_object('log',coalesce((select jsonb_agg(v) from (select id,uid,name,actor as "by",act,data,extract(epoch from at)*1000 as at from jb_audit where (action<>'player' or uid=(q->>'id')::bigint) and id<coalesce((q->>'before')::bigint,9223372036854775807) and (coalesce(q->>'act','')='' or act=q->>'act') and concat_ws(' ',actor,name,data) ilike '%'||coalesce(q->>'q','')||'%' order by id desc limit 100)v),'[]'));end if;
 if action='words' then return jsonb_build_object('words',(select words from jb_control));end if;
 if action='conf' then return jsonb_build_object('conf',cfg0);end if;
 if action='admins' then return jsonb_build_object('L',coalesce((select jsonb_agg(jsonb_build_object('id',s.uid,'role',s.role,'name',m.username,'off',s.off::int,'made',extract(epoch from s.made)*1000)) from jb_staff s join member_accounts m on m.user_id=s.uid),'[]'),'S','[]'::jsonb);end if;
 if action='backups' then return jsonb_build_object('L',coalesce((select jsonb_agg(jsonb_build_object('f',f,'at',extract(epoch from at)*1000,'n',octet_length(body::text)) order by at desc) from jb_archive),'[]'));end if;
 if action='download' then result:=jsonb_build_object('body',(select body from jb_archive where f=q->>'f'));
 elsif action='backup' then if q?'del' then delete from jb_archive where f=q->>'del';else perform jb_snapshot();end if;
 elsif action='adminadd' then select user_id into strict staff_id from member_accounts where username=lower(q->>'name');insert into jb_staff(uid,role) values(staff_id,q->>'role');
 elsif action='adminset' then staff_id:=(q->>'id')::uuid;if q?'del' then delete from jb_staff where uid=staff_id;else update jb_staff set role=coalesce(q->>'role',role),off=coalesce((q->>'off')::boolean,off) where uid=staff_id;end if;
 elsif action='confset' then if jsonb_typeof(q->'conf') is distinct from 'object' or length(q::text)>4000 then raise exception 'fields';end if;update jb_control set cfg=cfg|| (q->'conf');
 elsif action='wordset' then if length(q::text)>90000 then raise exception 'fields';end if;update jb_control set words=jsonb_build_object('block',q->'block','allow',q->'allow','own',q->'own');
 elsif action='say' then insert into jb_events(player_id,payload) select id,jsonb_build_object('t','sys','x',txt) from jb_players where seen_at>now()-interval '45 seconds';result:=jsonb_build_object('n',(select count(*) from jb_players where seen_at>now()-interval '45 seconds'));
 elsif action='room' then
 if op='msg' then perform jb_emit(q->>'code',jsonb_build_object('t','sys','x',txt));
 elsif op='out' then target:=(q->>'uid')::bigint;if exists(select 1 from jb_members where room_code=q->>'code' and player_id=target) then perform jb_emit(q->>'code',jsonb_build_object('t','out','why','admin','x',txt),null,target);perform jb_leave(target);end if;
 elsif op='close' then perform jb_emit(q->>'code',jsonb_build_object('t','closed','why','admin','x',txt));for target in select player_id from jb_members where room_code=q->>'code' loop perform jb_leave(target);end loop;
 else raise exception 'fields';end if;
 elsif action='report' then update jb_player_reports set reviewed_at=now(),reviewed_by=actor_id,resolution=left(q->>'res',160) where id=(q->>'id')::bigint or ((q->>'all')::boolean and subject_id=(select subject_id from jb_player_reports where id=(q->>'id')::bigint) and reviewed_at is null);
 elsif action='banadd' then insert into jb_blocks(kind,val,until_at,why,actor) values(q->>'kind',left(q->>'val',128),now()+make_interval(days=>case when (q->>'days')::int<0 then 36500 else (q->>'days')::int end),txt,actor_name);
 elsif action='bandel' then delete from jb_blocks where id=(q->>'id')::bigint;
 elsif action in ('act','pic') then
 target:=(q->>'id')::bigint;select * into strict person from jb_players where id=target for update;
 if exists(select 1 from public.xmcgame_admins where user_id=person.user_id) or exists(select 1 from jb_staff where uid=person.user_id and not off) then raise exception 'self';end if;
 if tier<2 and action='act' and op not in ('kick','mute','unmute','warn','ban','note','pic') then raise exception 'perm';end if;
 expiry:=now()+make_interval(secs=>86400*case when (q->>'days')::numeric=-1 then 36500 else coalesce((q->>'days')::numeric,1) end);
 if tier<2 and expiry>now()+interval '7 days' then raise exception 'perm';end if;
 if action='pic' then update jb_players set approved_img=case when q->>'ok'='1' then pending_img else approved_img end,pending_img=null where id=target and submitted=(q->>'at')::bigint;
 elsif op='note' then update jb_players set note=left(q->>'note',1000) where id=target;
 elsif op='warn' then insert into jb_events(player_id,payload) values(target,jsonb_build_object('t','warn','x',txt));
 elsif op='mute' then update jb_players set muted_until=expiry,reason=txt where id=target;
 elsif op='unmute' then update jb_players set muted_until=null where id=target;
 elsif op='ban' then update jb_players set banned=true,ban_until=expiry,reason=txt where id=target;
 if tier>=2 then insert into jb_blocks(kind,val,until_at,why,actor,uid) select k,v,expiry,txt,actor_name,target from (values ('ip',person.netaddr),('dev',person.device)) z(k,v) where (q->>k)::boolean and v is not null;end if;
 elsif op='unban' then update jb_players set banned=false,ban_until=null,reason=null where id=target;delete from jb_blocks where uid=target;
 elsif op='rename' then update jb_players set name=coalesce(nullif(left(trim(q->>'name'),14),''),'Player '||target) where id=target;
 elsif op='pic' then update jb_players set pending_img=null,approved_img=null where id=target;
 elsif op='xp' then newxp:=case when q?'lvl' then (100+25*((q->>'lvl')::int-2))*((q->>'lvl')::int-1) else (q->>'xp')::int end;if newxp not between 0 and 100000000 then raise exception 'num';end if;update jb_players set xp=newxp where id=target;
 elsif op='stats' then update jb_players set xp=0,games=0,wins=0,losses=0,draws=0,kills=0,secs=0,streak=0,best=0 where id=target;
 elsif op='delete' then if tier<>3 or q->>'sure' is distinct from person.name then raise exception 'sure';end if;perform jb_leave(target);delete from jb_players where id=target;
 elsif op not in ('kick','logout') then raise exception 'fields';end if;
 if op in ('ban','kick','logout') then perform jb_leave(target);delete from jb_sessions where player_id=target;end if;
 if op='logout' then delete from auth.sessions where user_id=person.user_id;end if;
 if op in ('xp','stats','rename','pic') then insert into jb_events(player_id,payload) select id,jsonb_build_object('t','me','me',jb_profile(p)) from jb_players p where id=target;end if;
 else raise exception 'fields';end if;
 insert into jb_audit(actor,act,uid,name,data) values(actor_name,case when action='act' then op else action end,target,person.name,q-'pass'-'old'-'conf'-'block'-'allow'-'own');
 return result;
end $$;
revoke all on function public.jerboa_console(text,jsonb) from public,anon;
grant execute on function public.jerboa_console(text,jsonb) to authenticated;
