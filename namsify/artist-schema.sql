-- Run in a dedicated Namsify Supabase project. No service key in the client.
begin;
create table public.namsify_artists (
 id uuid primary key references auth.users(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 2 and 80),
 bio text not null default '' check (char_length(bio)<=1000)
);
create table public.namsify_artist_tracks (
 id uuid primary key,
 artist_id uuid not null references public.namsify_artists(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 1 and 120),
 genre text not null default '' check (char_length(genre)<=60),
 language text not null default '' check (char_length(language)<=60),
 audio_path text not null unique,
 cover_path text,
 rights_confirmed boolean not null check(rights_confirmed),
 created_at timestamptz not null default now(),
 check(audio_path in (artist_id::text||'/'||id::text||'/audio.mp3',artist_id::text||'/'||id::text||'/audio.m4a',artist_id::text||'/'||id::text||'/audio.wav')),
 check(cover_path is null or cover_path in (artist_id::text||'/'||id::text||'/cover.jpg',artist_id::text||'/'||id::text||'/cover.png',artist_id::text||'/'||id::text||'/cover.webp'))
);
create index namsify_tracks_artist_idx on public.namsify_artist_tracks(artist_id,created_at desc);
create index namsify_tracks_date_idx on public.namsify_artist_tracks(created_at desc);
alter table public.namsify_artists enable row level security;
alter table public.namsify_artist_tracks enable row level security;
revoke all on public.namsify_artists,public.namsify_artist_tracks from anon,authenticated;
grant select on public.namsify_artists,public.namsify_artist_tracks to anon,authenticated;
grant insert,update on public.namsify_artists to authenticated;
grant insert(id,artist_id,title,genre,language,audio_path,cover_path,rights_confirmed),delete on public.namsify_artist_tracks to authenticated;
create policy namsify_artist_read on public.namsify_artists for select to anon,authenticated using(true);
create policy namsify_artist_create on public.namsify_artists for insert to authenticated with check((select auth.uid())=id and coalesce((select auth.jwt())->>'is_anonymous','false')='false');
create policy namsify_artist_edit on public.namsify_artists for update to authenticated using((select auth.uid())=id) with check((select auth.uid())=id);
create policy namsify_track_read on public.namsify_artist_tracks for select to anon,authenticated using(true);
create policy namsify_track_publish on public.namsify_artist_tracks for insert to authenticated with check((select auth.uid())=artist_id and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and rights_confirmed and exists(select 1 from storage.objects o where o.bucket_id='namsify-artist-media' and o.name=audio_path) and (cover_path is null or exists(select 1 from storage.objects o where o.bucket_id='namsify-artist-media' and o.name=cover_path)));
create policy namsify_track_delete on public.namsify_artist_tracks for delete to authenticated using((select auth.uid())=artist_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('namsify-artist-media','namsify-artist-media',false,20971520,array['audio/mpeg','audio/mp4','audio/x-m4a','audio/wav','audio/x-wav','image/jpeg','image/png','image/webp']);
create policy namsify_media_upload on storage.objects for insert to authenticated with check(bucket_id='namsify-artist-media' and (storage.foldername(name))[1]=(select auth.uid())::text and coalesce((select auth.jwt())->>'is_anonymous','false')='false' and exists(select 1 from public.namsify_artists a where a.id=(select auth.uid())) and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/(audio\.(mp3|m4a|wav)|cover\.(jpg|png|webp))$');
create policy namsify_media_owner_read on storage.objects for select to authenticated using(bucket_id='namsify-artist-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy namsify_media_published_read on storage.objects for select to anon,authenticated using(bucket_id='namsify-artist-media' and exists(select 1 from public.namsify_artist_tracks t where t.audio_path=name or t.cover_path=name));
create policy namsify_media_delete on storage.objects for delete to authenticated using(bucket_id='namsify-artist-media' and (storage.foldername(name))[1]=(select auth.uid())::text and not exists(select 1 from public.namsify_artist_tracks t where t.audio_path=name or t.cover_path=name));
commit;
