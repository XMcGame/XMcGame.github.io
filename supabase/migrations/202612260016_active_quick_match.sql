alter table xmcgame_private.jb_rooms add column quick_pair boolean not null default false;
do $fix$
declare src text;
begin
select pg_get_functiondef('xmcgame_private.jb_view(xmcgame_private.jb_rooms)'::regprocedure) into src;
execute replace(src,'''code'',r.code','''quick'',r.quick_pair,''code'',r.code');
select pg_get_functiondef('xmcgame_private.jb_command(bigint,jsonb)'::regprocedure) into src;
if position('if t=''quick'' then select code into c' in src)=0 then raise exception 'unexpected version';end if;
src:=replace(src,'where r0.public and r0.state=''lobby''','where r0.public and h.seen_at>now()-interval ''35 seconds'' and not h.banned and jsonb_array_length(r0.seats)<6 and (not r0.quick_pair or jsonb_array_length(r0.seats)=1) and r0.state=''lobby''');
src:=replace(src,'select code into c from xmcgame_private.jb_rooms where public and state=''lobby'' and jsonb_array_length(seats)<6','select live.code into c from xmcgame_private.jb_rooms live join xmcgame_private.jb_players hp on hp.id=live.host_id where live.public and live.state=''lobby'' and hp.seen_at>now()-interval ''35 seconds'' and not hp.banned and (not live.quick_pair or jsonb_array_length(live.seats)=1) and jsonb_array_length(live.seats)<6');
src:=replace(src,'order by jsonb_array_length(seats) desc limit 1','order by live.quick_pair desc,jsonb_array_length(live.seats) desc,live.updated_at limit 1');
src:=replace(src,'if jsonb_array_length(r.seats)>=6 then','if (r.quick_pair and jsonb_array_length(r.seats)>=2) or jsonb_array_length(r.seats)>=6 then');
src:=replace(src,'''rdy'',0,''p'',xmcgame_private.jb_profile(p)','''rdy'',case when r.quick_pair and m->>''t''=''quick'' then 1 else 0 end,''p'',xmcgame_private.jb_profile(p)');
src:=replace(src,'insert into xmcgame_private.jb_members(player_id,room_code) values(pid,c);','if t=''make'' and m->>''t''=''quick'' then update xmcgame_private.jb_rooms set quick_pair=true where code=c; end if;insert into xmcgame_private.jb_members(player_id,room_code) values(pid,c);');
execute src;
end $fix$;
