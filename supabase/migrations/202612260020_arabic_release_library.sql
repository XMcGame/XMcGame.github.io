create table public.arabic_releases(
slug text primary key check(slug ~ '^[a-z0-9-]{1,70}$'),title text not null check(length(title) between 1 and 180),version text not null,summary text not null,steps text not null,
cover text not null check(cover ~ '^[a-z0-9-]+\.(jpg|png|webp)$'), archive text not null check(archive ~ '^[a-zA-Z0-9_.-]+\.zip$'), bytes bigint not null, downloads bigint not null default 0, created_at timestamptz default now());
alter table public.arabic_releases enable row level security;
revoke all on public.arabic_releases from anon,authenticated;
grant select on public.arabic_releases to anon,authenticated;
grant insert,update,delete on public.arabic_releases to authenticated;
create policy read_releases on public.arabic_releases for select using(true);
create policy manage_releases on public.arabic_releases for all to authenticated using(exists(select 1 from public.xmcgame_admins where user_id=auth.uid())) with check(exists(select 1 from public.xmcgame_admins where user_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('arabic-releases','arabic-releases',true,52428800,array['application/zip','image/jpeg','image/png','image/webp']);
create policy manage_arabic_files on storage.objects for all to authenticated using(bucket_id='arabic-releases' and exists(select 1 from public.xmcgame_admins where user_id=auth.uid())) with check(bucket_id='arabic-releases' and exists(select 1 from public.xmcgame_admins where user_id=auth.uid()));
create function public.count_arabic_download(item text) returns bigint language sql security definer set search_path='' as $$ update public.arabic_releases set downloads=downloads+1 where slug=item returning downloads $$;
revoke all on function public.count_arabic_download(text) from public;
grant execute on function public.count_arabic_download(text) to anon,authenticated;
insert into public.arabic_releases(slug,title,version,summary,steps,cover,archive,bytes) values('hellraiser-revival-ar','Clive Barker’s Hellraiser: Revival','Windows · 1.3.0','ملفات اللغة العربية للكمبيوتر. تحتاج إلى نسخة اللعبة على جهازك.',E'أغلق اللعبة وفك ضغط ملف ZIP.\nافتح مجلد تثبيت اللعبة واحتفظ بنسخة من الملفات التي تحمل الأسماء نفسها.\nانسخ مجلد Hellraiser من الأرشيف إلى مجلد التثبيت ووافق على دمج المجلدات.\nتحقق من وجود الملفات الثلاثة في Hellraiser/Content/Paks ثم شغّل اللعبة.\nللإزالة، احذف الملفات الثلاثة التي تبدأ بـ pakchunk999-Windows_Arabic_P واستعد نسختك الاحتياطية إن وجدت.','hellraiser.jpg','HellraiserRevival_v1.3.0_Arabic_XMcGame.zip',6828889);
