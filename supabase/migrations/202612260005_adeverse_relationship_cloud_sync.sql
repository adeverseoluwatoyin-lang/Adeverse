-- ADEVERSE Virtual Relationship Centre cloud synchronization
-- Each row is private to its authenticated owner. JSON payloads hold one bounded
-- feature record (characters, chats, relationship profile, family, circles or activities).
create table if not exists public.adeverse_relationship_cloud_state (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  state_key text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint adeverse_relationship_cloud_state_owner_key unique (owner_id, state_key),
  constraint adeverse_relationship_cloud_state_key_length check (char_length(state_key) between 1 and 180)
);
create index if not exists adeverse_relationship_cloud_state_owner_updated_idx
  on public.adeverse_relationship_cloud_state(owner_id, updated_at desc);
alter table public.adeverse_relationship_cloud_state enable row level security;
drop policy if exists "Owners read relationship cloud state" on public.adeverse_relationship_cloud_state;
create policy "Owners read relationship cloud state"
  on public.adeverse_relationship_cloud_state for select
  to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners insert relationship cloud state" on public.adeverse_relationship_cloud_state;
create policy "Owners insert relationship cloud state"
  on public.adeverse_relationship_cloud_state for insert
  to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners update relationship cloud state" on public.adeverse_relationship_cloud_state;
create policy "Owners update relationship cloud state"
  on public.adeverse_relationship_cloud_state for update
  to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners delete relationship cloud state" on public.adeverse_relationship_cloud_state;
create policy "Owners delete relationship cloud state"
  on public.adeverse_relationship_cloud_state for delete
  to authenticated using (auth.uid() = owner_id);
