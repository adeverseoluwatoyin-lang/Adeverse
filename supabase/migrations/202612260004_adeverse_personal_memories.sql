-- ADEVERSE Personal Memories & Life History: owner-private journal records
create table if not exists public.adeverse_life_memories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  person_name text not null,
  connection_type text not null default 'Friend',
  category text not null default 'Current Connections'
    check (category in ('Current Connections','Past Connections','New Acquaintances','Important People','Life Memories','Lessons from Relationships')),
  first_met_on date,
  location text,
  notes text,
  lesson text,
  important_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.adeverse_life_memories enable row level security;
drop policy if exists "Owners manage their life memories" on public.adeverse_life_memories;
create policy "Owners manage their life memories"
on public.adeverse_life_memories for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists adeverse_life_memories_owner_created_idx
on public.adeverse_life_memories(owner_id, created_at desc);
create index if not exists adeverse_life_memories_owner_category_idx
on public.adeverse_life_memories(owner_id, category);
