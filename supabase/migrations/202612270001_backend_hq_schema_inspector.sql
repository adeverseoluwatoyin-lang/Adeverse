-- ADEVERSE Backend HQ: founder-only read-only public schema inspector
-- Does not expose row data and does not execute user-supplied SQL.
create or replace function public.backend_hq_inspect_schema()
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, information_schema, auth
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
      'schema', t.table_schema,
      'name', t.table_name,
      'kind', case when t.table_type = 'VIEW' then 'view' else 'table' end,
      'columns', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', c.column_name,
          'type', c.data_type,
          'nullable', c.is_nullable = 'YES',
          'default_value', c.column_default
        ) order by c.ordinal_position)
        from information_schema.columns c
        where c.table_schema = t.table_schema and c.table_name = t.table_name
      ), '[]'::jsonb)
    ) order by t.table_name
  ), '[]'::jsonb)
  into result
  from information_schema.tables t
  where t.table_schema = 'public'
    and t.table_type in ('BASE TABLE', 'VIEW')
    and t.table_name not like 'pg_%';

  return result;
end;
$$;

revoke all on function public.backend_hq_inspect_schema() from public, anon;
grant execute on function public.backend_hq_inspect_schema() to authenticated;
comment on function public.backend_hq_inspect_schema() is
  'Founder-only read-only schema metadata inspector. Returns public table/view names and column metadata; never returns row data.';
