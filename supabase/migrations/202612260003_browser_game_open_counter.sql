create or replace function public.xmcgame_observe(p_entry uuid,p_browser uuid,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_kind='view' or (p_kind='play' and exists(select 1 from public.xmcgame_entries where id=p_entry and kind='game' and published and not requires_ad and (id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid or browser_path is not null)))
 or (p_kind='download' and exists(select 1 from public.xmcgame_entries where id=p_entry and published and download_url is not null and not requires_ad))
 then return xmcgame_private.record_observation(p_entry,p_browser,p_kind); end if;
 return false;
end $$;
