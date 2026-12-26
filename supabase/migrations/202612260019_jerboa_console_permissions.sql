do $fix$
declare src text;
begin
select pg_get_functiondef('public.jerboa_console(text,jsonb)'::regprocedure) into src;
src:=replace(src,'if action=''state'' then',$guard$
 if action='confset' then
  if exists(select 1 from jsonb_each(q->'conf') e where case
   when e.key in ('name','motd','maintMsg') then jsonb_typeof(e.value)<>'string' or length(e.value::text)>305
   when e.key in ('chat','pics','reg','maint') then e.value::text not in ('0','1')
   when e.key='xpMul' then e.value::numeric not between 0 and 10
   when e.key in ('picLvl','chatLvl','maxRooms','xpPlay','xpWin','xpKill','xpDraw','xpDay','chatDays','minSec') then e.value::text !~ '^[0-9]{1,6}$' or e.value::numeric>100000
   else true end) then raise exception 'fields';end if;
 end if;
 if action='wordset' and exists(select 1 from unnest(array['block','allow','own']) k where jsonb_typeof(q->k) is distinct from 'array' or exists(select 1 from jsonb_array_elements(q->k) v where jsonb_typeof(v)<>'string' or length(v::text)>64)) then raise exception 'fields';end if;
 if action='state' then$guard$);
src:=replace(src,'elsif op=''delete'' then',$pass$
 elsif op='pass' then
  if tier<>3 or not exists(select 1 from member_accounts where user_id=person.user_id) then raise exception 'perm';end if;
  temp_pass:=encode(extensions.gen_random_bytes(16),'hex');
  update auth.users set encrypted_password=extensions.crypt(temp_pass,extensions.gen_salt('bf',10)),updated_at=now() where id=person.user_id;
  delete from auth.sessions where user_id=person.user_id;
  perform jb_leave(target);delete from jb_sessions where player_id=target;
  result:=jsonb_build_object('temp',temp_pass);
 elsif op='delete' then$pass$);
src:=replace(src,'''ids'',(select jsonb_agg(v->>''id'')','''awards'',(select jsonb_object_agg(player_id,xp) from jb_awards where match_id=m.id),''ids'',(select jsonb_agg(v->>''id'')');
src:=replace(src,'if op in (''ban'',''kick'',''logout'')','if op in (''ban'',''kick'',''logout'')');
execute src;
select pg_get_functiondef('xmcgame_private.jb_command(bigint,jsonb)'::regprocedure) into src;
src:=replace(src,'now()-b.started_at<interval ''30 seconds''','now()-b.started_at<make_interval(secs=>coalesce((opts->>''minSec'')::int,30))');
execute src;
end $fix$;
revoke all on function xmcgame_private.jb_snapshot() from public,anon,authenticated;
