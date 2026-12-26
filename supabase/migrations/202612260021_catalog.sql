create extension if not exists pg_net with schema extensions;
create function xmcgame_private.notify_catalog() returns trigger language plpgsql security definer set search_path='' as $$
declare g boolean:=tg_table_name='xmcgame_entries'; b text:='https://xmcgame.github.io/'; urls text[]:='{}'; r jsonb; s text;
begin
 for r in select distinct v from (values(to_jsonb(old)),(to_jsonb(new))) t(v) where v is not null loop
 if g and (r->>'kind'<>'game' or r->>'published'<>'true') then continue;end if;
 s:=r->>'slug';
 if s !~ '^[a-z0-9-]+$' then continue;end if;
 urls:=array_append(urls,b||case when g and s in ('pearl-tank','jerboa-mayhem') then 'games/'||s||'/' when g then 'release/?slug='||s when s='hellraiser-revival-ar' then 'translations/hellraiser-revival-ar/' else 'translations/?id='||s end);
 end loop;
 if cardinality(urls)>0 then
 perform net.http_post(url:='https://api.indexnow.org/indexnow',body:=jsonb_build_object('host','xmcgame.github.io','key','ad8c1a678ffe48ae941676c73b975862','urlList',(select jsonb_agg(distinct u) from unnest(urls||array[b,b||case when g then 'games/' else 'translations/' end]) u)),timeout_milliseconds:=10000);
 end if;
 return null;
end $$;
revoke all on function xmcgame_private.notify_catalog() from public;
create trigger announce_game after insert or delete or update of title,description,slug,published,cover_url,version,browser_path on public.xmcgame_entries for each row execute function xmcgame_private.notify_catalog();
create trigger announce_patch after insert or delete or update of title,summary,steps,version,cover,archive on public.arabic_releases for each row execute function xmcgame_private.notify_catalog();
