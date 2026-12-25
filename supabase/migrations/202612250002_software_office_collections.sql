-- ADEVERSE Software Development Office: shared workspace collections
-- Additive migration. Stores one JSONB collection per owner and workspace module.
create table if not exists public.software_office_collections (
  owner_id uuid not null references auth.users(id) on delete cascade,
  collection_key text not null,
  payload jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, collection_key),
  constraint software_office_collections_key_length check (char_length(collection_key) between 1 and 80),
  constraint software_office_collections_payload_object check (jsonb_typeof(payload) in ('array','object'))
);

create index if not exists software_office_collections_owner_idx
  on public.software_office_collections (owner_id);

alter table public.software_office_collections enable row level security;

drop policy if exists "Owners manage their software office collections"
  on public.software_office_collections;

create policy "Owners manage their software office collections"
  on public.software_office_collections
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

grant select, insert, update, delete
  on public.software_office_collections
  to authenticated;
