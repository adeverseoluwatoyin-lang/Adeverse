-- ADEVERSE migration 037: Music Creation & Audio Production Centre
-- Run once in the Supabase SQL Editor as project owner.

create table if not exists public.music_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled composition',
  description text,
  bpm integer not null default 100 check (bpm between 30 and 300),
  musical_key text not null default 'C major',
  project_state jsonb not null default '{"tracks":[]}'::jsonb,
  writing_state jsonb not null default '{"title":"Untitled song","lyrics":""}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists music_projects_owner_updated_idx
  on public.music_projects(owner_id, updated_at desc);

alter table public.music_projects enable row level security;
drop policy if exists "Owners manage their music projects" on public.music_projects;
create policy "Owners manage their music projects"
  on public.music_projects for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create table if not exists public.music_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.music_projects(id) on delete cascade,
  title text not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null default 0 check (file_size >= 0),
  duration_seconds numeric,
  created_at timestamptz not null default now()
);

create index if not exists music_assets_project_created_idx
  on public.music_assets(project_id, created_at desc);

alter table public.music_assets enable row level security;
drop policy if exists "Owners manage their music assets" on public.music_assets;
create policy "Owners manage their music assets"
  on public.music_assets for all
  using (auth.uid() = owner_id)
  with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.music_projects p
      where p.id = project_id and p.owner_id = auth.uid()
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music-studio', 'music-studio', false, 52428800,
  array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/webm','audio/ogg','audio/mp4','audio/aac','audio/flac','audio/x-m4a'])
on conflict (id) do update set
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners manage their music studio files" on storage.objects;
create policy "Owners manage their music studio files"
  on storage.objects for all
  using (bucket_id = 'music-studio' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'music-studio' and (storage.foldername(name))[1] = auth.uid()::text);
