create table public.xmcgame_live_events(id bigint primary key references xmcgame_private.jb_events(id) on delete cascade,user_id uuid not null,previous_id bigint not null,payload jsonb not null);
alter table public.xmcgame_live_events enable row level security;
revoke all on public.xmcgame_live_events from anon,authenticated;
grant select on public.xmcgame_live_events to authenticated;
create policy live_events_own on public.xmcgame_live_events for select to authenticated using ((select auth.uid())=user_id);
create function xmcgame_private.jb_live_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.xmcgame_live_events(id,user_id,previous_id,payload)
 select new.id,p.user_id,coalesce((select max(e.id) from xmcgame_private.jb_events e where e.player_id=new.player_id and e.id<new.id),0),new.payload
 from xmcgame_private.jb_players p where p.id=new.player_id;
 return new;
end $$;
revoke all on function xmcgame_private.jb_live_event() from public,anon,authenticated;
create trigger jb_live_event after insert on xmcgame_private.jb_events for each row execute function xmcgame_private.jb_live_event();
alter publication supabase_realtime add table public.xmcgame_live_events;
update public.xmcgame_entries set published=false where kind='patch';
