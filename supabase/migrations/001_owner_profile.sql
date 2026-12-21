-- ADEVERSE: owner profile foundation
-- Run in Supabase SQL Editor after creating the first owner Auth user.
-- This table intentionally contains no client-editable role or admin flag.

create table if not exists public.owner_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Abdul Rahman Shuaib',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.owner_profiles enable row level security;

revoke all on public.owner_profiles from anon;
grant select, insert, update on public.owner_profiles to authenticated;

 drop policy if exists "Owner can read own profile" on public.owner_profiles;
create policy "Owner can read own profile"
  on public.owner_profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Owner can create own profile" on public.owner_profiles;
create policy "Owner can create own profile"
  on public.owner_profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Owner can update own profile" on public.owner_profiles;
create policy "Owner can update own profile"
  on public.owner_profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.set_owner_profile_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists owner_profiles_updated_at on public.owner_profiles;
create trigger owner_profiles_updated_at
before update on public.owner_profiles
for each row execute function public.set_owner_profile_updated_at();

-- Important: disable public sign-ups in Authentication > Settings > User Signups.
-- Create the owner's account manually in Authentication > Users.
-- Never put a service_role/secret key in this app or in GitHub.
