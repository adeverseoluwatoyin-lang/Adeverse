-- ADEVERSE Software Development Office · Phase 1
-- Run once in the ADEVERSE Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.software_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Website',
  repository text,
  vercel_project_id text,
  production_url text,
  stack text not null default '',
  status text not null default 'Planning' check (status in ('Planning','Active','Paused','Completed','Needs verification')),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists software_projects_owner_updated_idx on public.software_projects(owner_id, updated_at desc);

create table if not exists public.software_project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.software_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date date,
  status text not null default 'Pending' check (status in ('Pending','In progress','Completed')),
  created_at timestamptz not null default now()
);
create index if not exists software_project_milestones_project_idx on public.software_project_milestones(project_id, created_at);

create table if not exists public.software_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.software_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  details text not null default '',
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Critical')),
  status text not null default 'To do' check (status in ('To do','In progress','Done')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists software_project_tasks_project_idx on public.software_project_tasks(project_id, status);

alter table public.software_projects enable row level security;
alter table public.software_project_milestones enable row level security;
alter table public.software_project_tasks enable row level security;

drop policy if exists "Owners manage their software projects" on public.software_projects;
create policy "Owners manage their software projects" on public.software_projects
 for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "Owners manage their project milestones" on public.software_project_milestones;
create policy "Owners manage their project milestones" on public.software_project_milestones
 for all to authenticated using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists (
    select 1 from public.software_projects p where p.id = project_id and p.owner_id = auth.uid()
  )
 );

drop policy if exists "Owners manage their project tasks" on public.software_project_tasks;
create policy "Owners manage their project tasks" on public.software_project_tasks
 for all to authenticated using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists (
    select 1 from public.software_projects p where p.id = project_id and p.owner_id = auth.uid()
  )
 );

create or replace function public.software_projects_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists software_projects_updated_at on public.software_projects;
create trigger software_projects_updated_at before update on public.software_projects
 for each row execute function public.software_projects_set_updated_at();
drop trigger if exists software_project_tasks_updated_at on public.software_project_tasks;
create trigger software_project_tasks_updated_at before update on public.software_project_tasks
 for each row execute function public.software_projects_set_updated_at();

grant select, insert, update, delete on public.software_projects to authenticated;
grant select, insert, update, delete on public.software_project_milestones to authenticated;
grant select, insert, update, delete on public.software_project_tasks to authenticated;
