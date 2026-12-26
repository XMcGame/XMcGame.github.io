create or replace function xmcgame_private.jb_departure() returns trigger language plpgsql security definer set search_path='' as $$
declare player_name text; last_seen timestamptz;
begin
 select name,seen_at into player_name,last_seen from xmcgame_private.jb_players where id=old.player_id;
 if player_name is not null then
 perform xmcgame_private.jb_emit(old.room_code,jsonb_build_object('t','departure','u',old.player_id::text,'name',player_name,'reason',case when last_seen<now()-interval '35 seconds' then 'offline' else 'left' end),old.player_id);
 end if;
 return old;
end $$;
revoke all on function xmcgame_private.jb_departure() from public,anon,authenticated;
create trigger jb_departure after delete on xmcgame_private.jb_members for each row execute function xmcgame_private.jb_departure();
do $change$
declare src text;
begin
 select pg_get_functiondef('public.xmcgame_jerboa_exchange(text,uuid,bigint,jsonb)'::regprocedure) into src;
 if position('90 seconds' in src)=0 then raise exception 'unexpected timeout';end if;
 execute replace(src,'90 seconds','35 seconds');
end $change$;
