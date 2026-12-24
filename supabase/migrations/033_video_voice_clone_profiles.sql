-- ADEVERSE Video Studio: private voice-clone profile and consent records.
create table if not exists public.video_voice_profiles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.video_projects(id) on delete cascade,
 display_name text not null check (char_length(display_name) between 2 and 80),
 sample_storage_path text not null,
 sample_mime_type text not null,
 sample_size_bytes bigint not null check (sample_size_bytes > 0 and sample_size_bytes <= 52428800),
 consent_confirmed boolean not null default false check (consent_confirmed = true),
 consent_statement text not null,
 provider text,
 provider_voice_id text,
 status text not null default 'sample_saved' check (status in ('sample_saved','provider_pending','ready','failed','deleted')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists video_voice_profiles_owner_idx on public.video_voice_profiles(user_id,created_at desc);
alter table public.video_voice_profiles enable row level security;
drop policy if exists "Owners manage their voice profiles" on public.video_voice_profiles;
create policy "Owners manage their voice profiles" on public.video_voice_profiles for all using (auth.uid()=user_id) with check (auth.uid()=user_id and consent_confirmed=true);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('video-voice-samples','video-voice-samples',false,52428800,array['audio/wav','audio/mpeg','audio/mp4','audio/webm','audio/ogg','audio/aac','audio/x-m4a']) on conflict(id) do update set public=false,file_size_limit=52428800;
drop policy if exists "Owners upload voice samples" on storage.objects;
create policy "Owners upload voice samples" on storage.objects for insert to authenticated with check(bucket_id='video-voice-samples' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners read voice samples" on storage.objects;
create policy "Owners read voice samples" on storage.objects for select to authenticated using(bucket_id='video-voice-samples' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners delete voice samples" on storage.objects;
create policy "Owners delete voice samples" on storage.objects for delete to authenticated using(bucket_id='video-voice-samples' and (storage.foldername(name))[1]=auth.uid()::text);
