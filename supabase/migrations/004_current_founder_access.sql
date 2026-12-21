-- ADEVERSE: add the current founder Auth account to owner access.
-- Run after 001_owner_profile.sql and 003_founder_owner_access.sql.
-- This is additive and idempotent: it does not remove any existing owner row.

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
