-- ADEVERSE Premium Video Editing Studio
create extension if not exists pgcrypto;

create table if not exists public.video_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  aspect_ratio text not null default '16:9',
  frame_rate integer not null default 30 check (frame_rate in (24,25,30,50,60)),
  status text not null default 'Draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.video_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  title text not null,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null default 0,
  duration_seconds numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.video_timeline_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  asset_id uuid not null references public.video_assets(id) on delete cascade,
  track_type text not null default 'video' check (track_type in ('video','audio','overlay')),
  track_number integer not null default 1,
  position_seconds numeric not null default 0 check (position_seconds >= 0),
  source_in_seconds numeric not null default 0 check (source_in_seconds >= 0),
  source_out_seconds numeric check (source_out_seconds is null or source_out_seconds >= source_in_seconds),
  title text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.video_edit_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  session_name text not null default 'Main edit',
  edit_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.video_studio_set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

do $$ declare t text; begin
 foreach t in array array['video_projects','video_timeline_items','video_edit_sessions'] loop
  execute format('drop trigger if exists %I on public.%I', t||'_updated_at', t);
  execute format('create trigger %I before update on public.%I for each row execute function public.video_studio_set_updated_at()', t||'_updated_at', t);
 end loop;
end $$;

alter table public.video_projects enable row level security;
alter table public.video_assets enable row level security;
alter table public.video_timeline_items enable row level security;
alter table public.video_edit_sessions enable row level security;

drop policy if exists "video_projects_owner_all" on public.video_projects;
create policy "video_projects_owner_all" on public.video_projects for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists "video_assets_owner_all" on public.video_assets;
create policy "video_assets_owner_all" on public.video_assets for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists "video_timeline_owner_all" on public.video_timeline_items;
create policy "video_timeline_owner_all" on public.video_timeline_items for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists "video_sessions_owner_all" on public.video_edit_sessions;
create policy "video_sessions_owner_all" on public.video_edit_sessions for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());


-- Enforce same-owner relationships even when a caller submits forged foreign keys.
create or replace function public.video_studio_enforce_owner_links()
returns trigger language plpgsql security invoker set search_path = public as $
begin
 if tg_table_name='video_assets' then
  if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
   raise exception 'Video project must belong to the same owner';
  end if;
 elsif tg_table_name='video_timeline_items' then
  if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
   raise exception 'Timeline project must belong to the same owner';
  end if;
  if not exists(select 1 from public.video_assets a where a.id=new.asset_id and a.project_id=new.project_id and a.owner_id=new.owner_id) then
   raise exception 'Timeline media must belong to the same owner and project';
  end if;
 elsif tg_table_name='video_edit_sessions' then
  if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
   raise exception 'Edit session project must belong to the same owner';
  end if;
 end if;
 return new;
end; $;

drop trigger if exists video_assets_owner_links on public.video_assets;
create trigger video_assets_owner_links before insert or update of project_id,owner_id on public.video_assets for each row execute function public.video_studio_enforce_owner_links();
drop trigger if exists video_timeline_owner_links on public.video_timeline_items;
create trigger video_timeline_owner_links before insert or update of project_id,asset_id,owner_id on public.video_timeline_items for each row execute function public.video_studio_enforce_owner_links();
drop trigger if exists video_sessions_owner_links on public.video_edit_sessions;
create trigger video_sessions_owner_links before insert or update of project_id,owner_id on public.video_edit_sessions for each row execute function public.video_studio_enforce_owner_links();

create index if not exists video_projects_owner_updated_idx on public.video_projects(owner_id,updated_at desc);
create index if not exists video_assets_project_idx on public.video_assets(owner_id,project_id,created_at desc);
create index if not exists video_timeline_project_position_idx on public.video_timeline_items(owner_id,project_id,position_seconds);
create index if not exists video_sessions_project_idx on public.video_edit_sessions(owner_id,project_id,updated_at desc);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('video-editing-assets','video-editing-assets',false,524288000,
 array['video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/wav','audio/webm','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=524288000,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "video_studio_owner_read" on storage.objects;
create policy "video_studio_owner_read" on storage.objects for select to authenticated using (bucket_id='video-editing-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "video_studio_owner_insert" on storage.objects;
create policy "video_studio_owner_insert" on storage.objects for insert to authenticated with check (bucket_id='video-editing-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "video_studio_owner_update" on storage.objects;
create policy "video_studio_owner_update" on storage.objects for update to authenticated using (bucket_id='video-editing-assets' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='video-editing-assets' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "video_studio_owner_delete" on storage.objects;
create policy "video_studio_owner_delete" on storage.objects for delete to authenticated using (bucket_id='video-editing-assets' and (storage.foldername(name))[1]=auth.uid()::text);
