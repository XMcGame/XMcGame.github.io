do $migration$
declare src text;
begin
 select pg_get_functiondef('xmcgame_private.jb_command(bigint,jsonb)'::regprocedure) into src;
 if position('if t=''chat'' then' in src)=0 then raise exception 'unexpected version';end if;
 src:=replace(src,'if t=''chat'' then',$signal$
 if t='rtc' then
  if m->>'room' is distinct from c or length(m::text)>18000 or m->>'type' not in ('offer','answer') or m->>'to' !~ '^[0-9]+$' then raise exception 'fields';end if;
  target:=(m->>'to')::bigint;
  if target is null or target=pid or not exists(select 1 from xmcgame_private.jb_members where room_code=c and player_id=target) then raise exception 'none';end if;
  perform xmcgame_private.jb_emit(c,jsonb_build_object('t','rtc','room',c,'from',pid::text,'type',m->>'type','sdp',m->>'sdp'),null,target);
  return '{}'::jsonb;
 end if;
 if t='chat' then$signal$);
 src:=replace(src,'''chat'',''u'',pid::text','''chat'',''mid'',left(m->>''mid'',48),''u'',pid::text');
 execute src;
end $migration$;
