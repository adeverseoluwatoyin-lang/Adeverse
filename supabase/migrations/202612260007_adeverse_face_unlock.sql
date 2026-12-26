-- ADEVERSE Face Unlock: device-bound WebAuthn credential registry.
-- Face templates never leave the device; only public keys are stored.
create table if not exists public.adeverse_face_credentials (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  credential_id text not null unique,
  public_key text not null,
  sign_count bigint not null default 0,
  transports text[] not null default '{}',
  device_name text not null default 'This device',
  device_type text,
  backed_up boolean not null default false,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists adeverse_face_credentials_owner_idx
  on public.adeverse_face_credentials(owner_id, created_at desc);
alter table public.adeverse_face_credentials enable row level security;
drop policy if exists "Owners read their face credentials" on public.adeverse_face_credentials;
create policy "Owners read their face credentials"
  on public.adeverse_face_credentials for select to authenticated
  using (owner_id = auth.uid());
drop policy if exists "Owners delete their face credentials" on public.adeverse_face_credentials;
create policy "Owners delete their face credentials"
  on public.adeverse_face_credentials for delete to authenticated
  using (owner_id = auth.uid());

create table if not exists public.adeverse_face_challenges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  challenge text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.adeverse_face_challenges enable row level security;
-- No client policies: challenges are managed only by the Edge Function service role.
