-- ADEVERSE: transfer sole founder / overall administrator access
-- Run this in the Supabase SQL Editor after migrations 001 and 003.
-- The target Auth user must already exist in Authentication > Users.

do $$
begin
  if not exists (
    select 1 from auth.users
    where id = 'c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid
  ) then
    raise exception 'Target Auth user does not exist. Create/verify this user in Supabase Authentication > Users first.';
  end if;
end
$$;

-- app_access is the founder-only access table; keep exactly one owner.
delete from public.app_access;

insert into public.app_access (user_id, role)
values ('c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid, 'owner');

insert into public.owner_profiles (id, display_name)
values ('c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid, 'Abdul Rahman Shuaib')
on conflict (id) do update
set display_name = excluded.display_name;

-- Verify the assignment.
select a.user_id, a.role, p.display_name
from public.app_access a
left join public.owner_profiles p on p.id = a.user_id
where a.user_id = 'c6091f68-c639-4d7b-889a-0e6e6a1aaa35'::uuid;
