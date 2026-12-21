-- ADEVERSE: secure founder access for the current Auth account.
-- Run after 001_owner_profile.sql.
-- This migration is self-contained for app_access; it does not rely on the
-- older 003 migration, which contains a previous Auth UID.
-- Additive and idempotent: it does not remove any existing owner row.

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

do $$
begin
  if not exists (
    select 1 from auth.users
    where id = 'c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid
  ) then
    raise exception 'Founder Auth user c6091f68-c639-4d7b-889a-0e6e6a1aaa35 was not found. Create/confirm this account in Supabase Authentication > Users first.';
  end if;
end
$$;

insert into public.app_access (user_id, role)
values ('c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid, 'owner')
on conflict (user_id) do update
set role = excluded.role;

insert into public.owner_profiles (id, display_name)
values ('c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid, 'Abdul Rahman Shuaib')
on conflict (id) do update
set display_name = excluded.display_name;

select a.user_id, a.role, p.display_name
from public.app_access a
left join public.owner_profiles p on p.id = a.user_id
where a.user_id = 'c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid;
