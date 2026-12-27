-- ADEVERSE Backend HQ: founder-only read-only RLS and policy inspector
-- Reports policy metadata only; it never reads application row data.
create or replace function public.backend_hq_inspect_security()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from public.app_access a
    where a.user_id = auth.uid() and a.role = 'owner'
  ) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'schema', n.nspname,
      'table_name', c.relname,
      'rls_enabled', c.relrowsecurity,
      'force_rls', c.relforcerowsecurity,
      'policies', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', p.policyname,
          'command', p.cmd,
          'permissive', p.permissive,
          'roles', p.roles,
          'using', p.qual,
          'with_check', p.with_check
        ) order by p.policyname)
        from pg_catalog.pg_policies p
        where p.schemaname = n.nspname and p.tablename = c.relname
      ), '[]'::jsonb)
    ) order by c.relname
  ), '[]'::jsonb)
  into result
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p')
    and c.relname not like 'pg_%';

  return result;
end;
$$;

revoke all on function public.backend_hq_inspect_security() from public, anon;
grant execute on function public.backend_hq_inspect_security() to authenticated;

comment on function public.backend_hq_inspect_security() is
  'Founder-only read-only RLS and policy metadata inspector. Does not return application row data.';
