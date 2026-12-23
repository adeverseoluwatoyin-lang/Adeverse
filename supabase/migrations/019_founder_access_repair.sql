-- ADEVERSE founder access repair.
-- Resolves the founder by the registered account email instead of relying on
-- historical hard-coded Auth UUIDs that changed during account setup.
-- Run in the Supabase SQL Editor as a project administrator.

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
  on public.app_access for select to authenticated
  using (user_id = auth.uid());

do $$
declare
  founder_id uuid;
begin
  select id into founder_id
  from auth.users
  where lower(email) = 'adeverseoluwatoyin@gmail.com'
  order by created_at desc
  limit 1;

  if founder_id is null then
    raise exception 'Founder account adeverseoluwatoyin@gmail.com was not found in Supabase Authentication > Users.';
  end if;

  insert into public.app_access (user_id, role)
  values (founder_id, 'owner')
  on conflict (user_id) do update set role = excluded.role;

  insert into public.owner_profiles (id, display_name)
  values (founder_id, 'Abdul Rahman Shuaib')
  on conflict (id) do update set display_name = excluded.display_name;
end
$$;

select u.id, u.email, a.role, p.display_name
from auth.users u
left join public.app_access a on a.user_id = u.id
left join public.owner_profiles p on p.id = u.id
where lower(u.email) = 'adeverseoluwatoyin@gmail.com';
