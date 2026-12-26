alter table xmcgame_private.jb_players add column show_pic boolean default true;
create function public.jb_runtime(account_id uuid default null,addr text default '',dev text default '') returns jsonb language plpgsql security definer set search_path=pg_catalog,xmcgame_private as $$
declare settings jsonb;begin
 select jsonb_build_object('cfg',cfg,'words',words) into settings from jb_control;
 if account_id is not null then
 if exists(select 1 from jb_blocks where until_at>now() and ((kind='ip' and val=addr) or (kind='dev' and val=dev))) then raise exception 'ban';end if;
 update jb_players set netaddr=left(addr,100),device=left(dev,100),banned=case when ban_until<now() then false else banned end,ban_until=case when ban_until<now() then null else ban_until end where user_id=account_id;
 end if;
 return settings;
end $$;
revoke all on function public.jb_runtime(uuid,text,text) from public,anon,authenticated;
grant execute on function public.jb_runtime(uuid,text,text) to service_role;
do $fix$
declare src text;
begin
 select pg_get_functiondef('xmcgame_private.jb_profile(xmcgame_private.jb_players)'::regprocedure) into src;
 src:=replace(src,'''pic'',0,''usepic'',0,''haspic'',0,''pend'',0','''pic'',(p.approved_img is not null and p.show_pic)::int,''image'',case when p.show_pic then p.approved_img end,''usepic'',p.show_pic::int,''haspic'',(p.approved_img is not null)::int,''pend'',(p.pending_img is not null)::int');
 execute src;
 select pg_get_functiondef('xmcgame_private.jb_command(bigint,jsonb)'::regprocedure) into src;
 src:=replace(src,'declare p xmcgame_private.jb_players;', 'declare opts jsonb:=(select cfg from xmcgame_private.jb_control);p xmcgame_private.jb_players;');
 src:=replace(src,'if t=''profile'' then',$inside$
 if t='pic' or t='picdel' then
  if t='pic' then
   if coalesce(opts->>'pics','1')='0' or xmcgame_private.jb_level(p.xp)<coalesce((opts->>'picLvl')::int,1) or length(m->>'d')>65000 or m->>'d' !~ '^/9j/[A-Za-z0-9+/]+=*$' then raise exception 'fields';end if;
   update xmcgame_private.jb_players set pending_img=m->>'d',submitted=(extract(epoch from clock_timestamp())*1000)::bigint where id=pid returning * into p;
  else update xmcgame_private.jb_players set pending_img=null,approved_img=null where id=pid returning * into p;end if;
  return jsonb_build_object('me',xmcgame_private.jb_profile(p));
 end if;
 if t='set' and m?'usepic' then update xmcgame_private.jb_players set show_pic=(m->>'usepic')::boolean where id=pid;end if;
 if t in ('quick','join','make') and opts->>'maint'='1' then raise exception 'off';end if;
 if t='profile' then$inside$);
 src:=replace(src,'if t=''chat'' then if length', $inside$if t='chat' then
 if p.muted_until>now() or opts->>'chat'='0' or xmcgame_private.jb_level(p.xp)<coalesce((opts->>'chatLvl')::int,1) then raise exception 'off';end if;
 if coalesce((opts->>'chatDays')::int,14)>0 then
 insert into xmcgame_private.jb_chatlog(uid,name,room,x,raw) values(pid,p.name,c,left(m->>'x',120),left(m->>'raw',120));
 end if;
 if length$inside$);
 src:=replace(src,'from xmcgame_private.jb_rooms)>=200','from xmcgame_private.jb_rooms)>=coalesce((opts->>''maxRooms'')::int,200)');
 src:=replace(src,'2000-coalesce(sum(xp)','coalesce((opts->>''xpDay'')::int,2000)-coalesce(sum(xp)');
 src:=replace(src,'addxp=least(cap,20+(case when w=idx then 60 when w<0 then 20 else 0 end)+k*8);',$award$
 addxp=least(cap,round((coalesce((opts->>'xpPlay')::int,20)+case when w=idx then coalesce((opts->>'xpWin')::int,60) when w<0 then coalesce((opts->>'xpDraw')::int,20) else 0 end+k*coalesce((opts->>'xpKill')::int,8))*coalesce((opts->>'xpMul')::numeric,1))::int);
 $award$);
 execute src;
end $fix$;
create extension if not exists pg_cron;
select cron.schedule('jerboa-nightly','10 2 * * *',$job$
delete from xmcgame_private.jb_chatlog where at<now()-make_interval(days=>coalesce((select (cfg->>'chatDays')::int from xmcgame_private.jb_control),14));
select xmcgame_private.jb_snapshot();
$job$);
