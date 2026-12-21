-- ADEVERSE: founder / overall administrator access
-- Run in the ADEVERSE Supabase SQL Editor.
-- The frontend AuthGate expects app_access.user_id and app_access.role = 'owner'.

create table if not exists public.app_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner'))
);

alter table public.app_access enable row level security;

revoke all on public.app_access from anon;
revoke insert, update, delete on public.app_access from authenticated;
grant select on public.app_access to authenticated;

drop policy if exists "Users can read their own app access" on public.app_access;
create policy "Users can read their own app access"
  on public.app_access
  for select
  to authenticated
  using (user_id = auth.uid());

-- Assign the newly created Auth account as the sole ADEVERSE owner.
insert into public.app_access (user_id, role)
values ('2b657bb2-eadd-4722-9cad-3715ebe1c03e'::uuid, 'owner')
on conflict (user_id) do update
set role = excluded.role;

-- Create the founder profile if the profile table has already been installed.
insert into public.owner_profiles (id, display_name)
values ('2b657bb2-eadd-4722-9cad-3715ebe1c03e'::uuid, 'Abdul Rahman Shuaib')
on conflict (id) do nothing;
