-- ADEVERSE Backend HQ: founder-only migration registry
create table if not exists public.backend_hq_migration_registry (
  migration_id text primary key,
  file_name text not null,
  checksum text,
  status text not null default 'applied' check (status in ('applied')),
  notes text,
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default now()
);

alter table public.backend_hq_migration_registry enable row level security;
revoke all on public.backend_hq_migration_registry from anon, authenticated;
grant select on public.backend_hq_migration_registry to authenticated;
revoke insert, update, delete on public.backend_hq_migration_registry from authenticated;

drop policy if exists "Founder can read migration registry" on public.backend_hq_migration_registry;
create policy "Founder can read migration registry"
on public.backend_hq_migration_registry for select to authenticated
using (exists (select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'));

drop policy if exists "Founder can register migrations" on public.backend_hq_migration_registry;
create policy "Founder can register migrations"
on public.backend_hq_migration_registry for insert to authenticated
with check (recorded_by = auth.uid() and exists (
  select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
));

create or replace function public.backend_hq_list_migrations()
returns setof public.backend_hq_migration_registry
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ) then raise exception 'Founder access required' using errcode = '42501'; end if;
  return query select * from public.backend_hq_migration_registry order by recorded_at desc;
end;
$$;

create or replace function public.backend_hq_register_applied_migration(
  p_migration_id text,
  p_file_name text,
  p_checksum text default null,
  p_notes text default null
)
returns public.backend_hq_migration_registry
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare result public.backend_hq_migration_registry;
begin
  if auth.uid() is null or not exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ) then raise exception 'Founder access required' using errcode = '42501'; end if;
  if p_migration_id is null or p_migration_id !~ '^[0-9]{8,20}$' then
    raise exception 'Migration ID must contain 8 to 20 digits';
  end if;
  if p_file_name is null or p_file_name !~ '^[0-9]{8,20}_[A-Za-z0-9_.-]+\.sql$' then
    raise exception 'Use a valid timestamped SQL migration filename';
  end if;
  if left(p_file_name, length(p_migration_id)) <> p_migration_id then
    raise exception 'Migration ID must match the filename prefix';
  end if;
  insert into public.backend_hq_migration_registry
    (migration_id, file_name, checksum, notes, recorded_by)
  values (p_migration_id, p_file_name, nullif(p_checksum, ''), nullif(p_notes, ''), auth.uid())
  returning * into result;
  return result;
end;
$$;

revoke all on function public.backend_hq_list_migrations() from public, anon;
revoke all on function public.backend_hq_register_applied_migration(text,text,text,text) from public, anon;
grant execute on function public.backend_hq_list_migrations() to authenticated;
grant execute on function public.backend_hq_register_applied_migration(text,text,text,text) to authenticated;
