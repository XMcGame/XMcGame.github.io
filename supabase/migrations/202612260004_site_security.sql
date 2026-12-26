alter table public.xmcgame_entries add constraint own_site_downloads check (download_url is null or download_url ~ '^https://(xmcgame\.github\.io/|rrnxzavdlwyegutpprig\.supabase\.co/storage/v1/object/public/xmcgame-public-downloads/)');
delete from public.xmcgame_entries where id='70c072e6-dd96-41d5-8f32-fc71bcaeb998'::uuid and slug='paper-moon';
