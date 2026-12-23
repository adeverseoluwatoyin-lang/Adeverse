-- ADEVERSE Premium Video Editing Studio: signature-workflow data layer
-- Story Atlas, Edit DNA, Rhythm Forge, FramePilot, Time Machine and Export Doctor foundations.
create extension if not exists pgcrypto;

create table if not exists public.video_edit_branches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  parent_branch_id uuid references public.video_edit_branches(id) on delete set null,
  name text not null default 'Main',
  description text not null default '',
  branch_state jsonb not null default '{}'::jsonb,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.video_project_snapshots (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  branch_id uuid references public.video_edit_branches(id) on delete set null,
  label text not null,
  notes text not null default '',
  snapshot_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.video_edit_dna (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.video_projects(id) on delete cascade,
  name text not null,
  description text not null default '',
  recipe jsonb not null default '{}'::jsonb,
  is_template boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.video_beat_markers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  audio_asset_id uuid references public.video_assets(id) on delete cascade,
  time_seconds numeric not null check (time_seconds >= 0),
  intensity numeric not null default 0 check (intensity >= 0 and intensity <= 1),
  marker_type text not null default 'beat' check (marker_type in ('beat','bar','accent','manual')),
  created_at timestamptz not null default now()
);

create table if not exists public.video_format_variants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  name text not null,
  aspect_ratio text not null check (aspect_ratio in ('16:9','9:16','1:1','4:5','21:9')),
  framing_state jsonb not null default '{}'::jsonb,
  export_settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id,name)
);

create table if not exists public.video_export_preflights (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.video_projects(id) on delete cascade,
  branch_id uuid references public.video_edit_branches(id) on delete set null,
  variant_id uuid references public.video_format_variants(id) on delete set null,
  report jsonb not null default '{}'::jsonb,
  severity text not null default 'info' check (severity in ('info','warning','blocking')),
  created_at timestamptz not null default now()
);

create or replace function public.video_studio_enforce_signature_links()
returns trigger language plpgsql security invoker set search_path = public as $$
declare
  related_owner uuid;
  related_project uuid;
begin
  if tg_table_name='video_edit_branches' then
    if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Branch project must belong to the same owner';
    end if;
    if new.parent_branch_id is not null and not exists(
      select 1 from public.video_edit_branches b where b.id=new.parent_branch_id and b.project_id=new.project_id and b.owner_id=new.owner_id
    ) then raise exception 'Parent branch must belong to the same owner and project'; end if;
  elsif tg_table_name='video_project_snapshots' then
    if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Snapshot project must belong to the same owner';
    end if;
    if new.branch_id is not null and not exists(
      select 1 from public.video_edit_branches b where b.id=new.branch_id and b.project_id=new.project_id and b.owner_id=new.owner_id
    ) then raise exception 'Snapshot branch must belong to the same owner and project'; end if;
  elsif tg_table_name='video_edit_dna' then
    if new.project_id is not null and not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Edit DNA project must belong to the same owner';
    end if;
  elsif tg_table_name='video_beat_markers' then
    if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Beat marker project must belong to the same owner';
    end if;
    if new.audio_asset_id is not null and not exists(
      select 1 from public.video_assets a where a.id=new.audio_asset_id and a.project_id=new.project_id and a.owner_id=new.owner_id and a.mime_type like 'audio/%'
    ) then raise exception 'Beat marker source must be an audio asset in the same project'; end if;
  elsif tg_table_name='video_format_variants' then
    if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Format variant project must belong to the same owner';
    end if;
  elsif tg_table_name='video_export_preflights' then
    if not exists(select 1 from public.video_projects p where p.id=new.project_id and p.owner_id=new.owner_id) then
      raise exception 'Export preflight project must belong to the same owner';
    end if;
    if new.branch_id is not null and not exists(
      select 1 from public.video_edit_branches b where b.id=new.branch_id and b.project_id=new.project_id and b.owner_id=new.owner_id
    ) then raise exception 'Export branch must belong to the same owner and project'; end if;
    if new.variant_id is not null and not exists(
      select 1 from public.video_format_variants v where v.id=new.variant_id and v.project_id=new.project_id and v.owner_id=new.owner_id
    ) then raise exception 'Export variant must belong to the same owner and project'; end if;
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['video_edit_branches','video_project_snapshots','video_edit_dna','video_beat_markers','video_format_variants','video_export_preflights'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists %I on public.%I',t||'_owner_all',t);
    execute format('create policy %I on public.%I for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid())',t||'_owner_all',t);
  end loop;
  foreach t in array array['video_edit_branches','video_edit_dna','video_format_variants'] loop
    execute format('drop trigger if exists %I on public.%I',t||'_updated_at',t);
    execute format('create trigger %I before update on public.%I for each row execute function public.video_studio_set_updated_at()',t||'_updated_at',t);
  end loop;
  foreach t in array array['video_edit_branches','video_project_snapshots','video_edit_dna','video_beat_markers','video_format_variants','video_export_preflights'] loop
    execute format('drop trigger if exists %I on public.%I',t||'_owner_links',t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.video_studio_enforce_signature_links()',t||'_owner_links',t);
  end loop;
end $$;

create index if not exists video_edit_branches_project_idx on public.video_edit_branches(owner_id,project_id,updated_at desc);
create index if not exists video_project_snapshots_project_idx on public.video_project_snapshots(owner_id,project_id,created_at desc);
create index if not exists video_edit_dna_owner_idx on public.video_edit_dna(owner_id,updated_at desc);
create index if not exists video_beat_markers_project_time_idx on public.video_beat_markers(owner_id,project_id,time_seconds);
create index if not exists video_format_variants_project_idx on public.video_format_variants(owner_id,project_id,created_at);
create index if not exists video_export_preflights_project_idx on public.video_export_preflights(owner_id,project_id,created_at desc);
