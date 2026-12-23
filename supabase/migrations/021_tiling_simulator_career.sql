-- ADEVERSE migration 021: private Tiling Simulator & Virtual Tiling Career
create table if not exists public.tiling_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 180),
 room_type text not null default 'Other',
 surface_type text not null default 'Floor',
 length_m numeric(10,2) not null default 0,
 width_m numeric(10,2) not null default 0,
 tile_size text not null default '60 × 60 cm',
 tile_colour text not null default '#d8c8a9',
 pattern text not null default 'Straight',
 wastage_percent numeric(5,2) not null default 10,
 area_sqm numeric(12,3) not null default 0,
 tile_quantity integer not null default 0,
 estimated_total numeric(14,2) not null default 0,
 status text not null default 'Planning',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists tiling_projects_owner_created_idx on public.tiling_projects(owner_id,created_at desc);
alter table public.tiling_projects enable row level security;
drop policy if exists "Owners manage tiling projects" on public.tiling_projects;
create policy "Owners manage tiling projects" on public.tiling_projects for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);

create table if not exists public.tiling_clients (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 180),
 phone text not null default '',
 email text not null default '',
 address text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now()
);
create index if not exists tiling_clients_owner_created_idx on public.tiling_clients(owner_id,created_at desc);
alter table public.tiling_clients enable row level security;
drop policy if exists "Owners manage tiling clients" on public.tiling_clients;
create policy "Owners manage tiling clients" on public.tiling_clients for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);

create table if not exists public.tiling_quotes (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 quote_number text not null,
 client_name text not null,
 project_name text not null default '',
 total numeric(14,2) not null default 0,
 status text not null default 'Draft',
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists tiling_quotes_owner_created_idx on public.tiling_quotes(owner_id,created_at desc);
alter table public.tiling_quotes enable row level security;
drop policy if exists "Owners manage tiling quotes" on public.tiling_quotes;
create policy "Owners manage tiling quotes" on public.tiling_quotes for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);

create table if not exists public.tiling_learning_progress (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 lesson_id text not null,
 completed boolean not null default false,
 completed_at timestamptz,
 updated_at timestamptz not null default now(),
 unique(owner_id,lesson_id)
);
create index if not exists tiling_learning_progress_owner_idx on public.tiling_learning_progress(owner_id);
alter table public.tiling_learning_progress enable row level security;
drop policy if exists "Owners manage tiling learning progress" on public.tiling_learning_progress;
create policy "Owners manage tiling learning progress" on public.tiling_learning_progress for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
create or replace function public.set_tiling_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists tiling_projects_updated_at on public.tiling_projects;
create trigger tiling_projects_updated_at before update on public.tiling_projects for each row execute function public.set_tiling_updated_at();
drop trigger if exists tiling_learning_progress_updated_at on public.tiling_learning_progress;
create trigger tiling_learning_progress_updated_at before update on public.tiling_learning_progress for each row execute function public.set_tiling_updated_at();
