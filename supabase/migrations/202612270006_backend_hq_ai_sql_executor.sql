-- ADEVERSE AI SQL Writer & Guarded Schema Executor
-- Executes only structured, allowlisted schema plans. Never accepts raw SQL text.

create table if not exists public.backend_hq_schema_execution_log (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  operation_count integer not null check (operation_count between 1 and 50),
  plan_summary jsonb not null,
  outcome text not null check (outcome in ('success', 'failed')),
  error_message text,
  created_at timestamptz not null default now(),
  constraint backend_hq_schema_execution_summary_object check (jsonb_typeof(plan_summary) = 'object')
);
create index if not exists backend_hq_schema_execution_log_owner_created_idx
  on public.backend_hq_schema_execution_log (owner_user_id, created_at desc);
alter table public.backend_hq_schema_execution_log enable row level security;
revoke all on public.backend_hq_schema_execution_log from anon, authenticated;
grant select on public.backend_hq_schema_execution_log to authenticated;
drop policy if exists "Founder reads own schema execution log" on public.backend_hq_schema_execution_log;
create policy "Founder reads own schema execution log" on public.backend_hq_schema_execution_log
  for select to authenticated using (
    owner_user_id = auth.uid()
    and exists (select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner')
  );

create or replace function public.backend_hq_execute_schema_plan(p_plan jsonb, p_confirmation text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, auth
as $$
declare
  v_op jsonb; v_col jsonb; v_type text; v_default text; v_table text;
  v_column text; v_index text; v_columns text; v_sql text;
  v_count integer := 0; v_summary jsonb := '[]'::jsonb; v_log_id uuid;
  v_allowed_types text[] := array['uuid','text','integer','bigint','boolean','timestamptz','date','jsonb','numeric','double precision'];
begin
  if auth.uid() is null or not exists (select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner') then
    raise exception 'Founder access required' using errcode = '42501';
  end if;
  if p_confirmation <> 'EXECUTE APPROVED SCHEMA PLAN' then
    raise exception 'Exact execution confirmation is required' using errcode = '42501';
  end if;
  perform set_config('statement_timeout', '15s', true);
  perform set_config('lock_timeout', '3s', true);
  if octet_length(p_plan::text) > 32768 then raise exception 'Schema plan exceeds the 32 KB limit'; end if;
  if coalesce(jsonb_typeof(p_plan), '') <> 'object' or coalesce(jsonb_typeof(p_plan->'operations'), '') <> 'array' then
    raise exception 'Plan must contain an operations array';
  end if;
  if jsonb_array_length(p_plan->'operations') < 1 or jsonb_array_length(p_plan->'operations') > 20 then
    raise exception 'Plan must contain between 1 and 20 operations';
  end if;

  begin
    for v_op in select value from jsonb_array_elements(p_plan->'operations') loop
      v_count := v_count + 1;
      if coalesce(v_op->>'schema', 'public') <> 'public' then raise exception 'Only the public schema is permitted'; end if;
      v_table := v_op->>'table';
      if v_table is null or v_table !~ '^[a-z][a-z0-9_]{0,62}$' then raise exception 'Invalid table identifier'; end if;

      if v_op->>'type' = 'create_table' then
        if coalesce(jsonb_typeof(v_op->'columns'), '') <> 'array' or jsonb_array_length(v_op->'columns') < 1 or jsonb_array_length(v_op->'columns') > 30 then
          raise exception 'create_table requires 1 to 30 columns';
        end if;
        v_columns := '';
        for v_col in select value from jsonb_array_elements(v_op->'columns') loop
          v_column := v_col->>'name'; v_type := lower(v_col->>'type');
          if v_column is null or v_column !~ '^[a-z][a-z0-9_]{0,62}$' then raise exception 'Invalid column identifier'; end if;
          if not (v_type = any(v_allowed_types)) then raise exception 'Column type is not permitted'; end if;
          if jsonb_typeof(v_col->'nullable') is distinct from 'boolean' then raise exception 'Each column must specify nullable as a boolean'; end if;
          v_columns := v_columns || case when v_columns = '' then '' else ', ' end || quote_ident(v_column) || ' ' || v_type;
          v_default := v_col->>'default';
          if v_default is not null then
            if v_default not in ('gen_random_uuid()', 'now()', 'true', 'false', '0') then raise exception 'Column default is not permitted'; end if;
            v_columns := v_columns || ' default ' || v_default;
          end if;
          if (v_col->>'nullable')::boolean = false then v_columns := v_columns || ' not null'; end if;
          if coalesce((v_col->>'primary_key')::boolean, false) then v_columns := v_columns || ' primary key'; end if;
          if coalesce((v_col->>'unique')::boolean, false) then v_columns := v_columns || ' unique'; end if;
        end loop;
        v_sql := 'create table public.' || quote_ident(v_table) || ' (' || v_columns || ')';
        execute v_sql;
        -- New tables are private by default: RLS is enabled and only the ADEVERSE owner may access rows.
        execute 'alter table public.' || quote_ident(v_table) || ' enable row level security';
        execute 'revoke all on table public.' || quote_ident(v_table) || ' from anon, authenticated';
        execute 'grant select, insert, update, delete on table public.' || quote_ident(v_table) || ' to authenticated';
        execute 'create policy adeverse_owner_all on public.' || quote_ident(v_table) ||
          ' for all to authenticated using (exists (select 1 from public.app_access a where a.user_id = auth.uid() and a.role = ''owner''))' ||
          ' with check (exists (select 1 from public.app_access a where a.user_id = auth.uid() and a.role = ''owner''))';
        v_summary := v_summary || jsonb_build_array(jsonb_build_object('type','create_table','table',v_table,'security','RLS enabled; founder-only policy'));

      elsif v_op->>'type' = 'add_column' then
        v_column := v_op->>'column'; v_type := lower(v_op->>'column_type');
        if v_column is null or v_column !~ '^[a-z][a-z0-9_]{0,62}$' then raise exception 'Invalid column identifier'; end if;
        if not (v_type = any(v_allowed_types)) then raise exception 'Column type is not permitted'; end if;
        v_sql := 'alter table public.' || quote_ident(v_table) || ' add column if not exists ' || quote_ident(v_column) || ' ' || v_type;
        v_default := v_op->>'default';
        if v_default is not null then
          if v_default not in ('gen_random_uuid()', 'now()', 'true', 'false', '0') then raise exception 'Column default is not permitted'; end if;
          v_sql := v_sql || ' default ' || v_default;
        end if;
        if coalesce((v_op->>'nullable')::boolean, true) = false then
          if v_default is null then raise exception 'A non-null added column must include an approved default'; end if;
          v_sql := v_sql || ' not null';
        end if;
        execute v_sql;
        v_summary := v_summary || jsonb_build_array(jsonb_build_object('type','add_column','table',v_table,'column',v_column));

      elsif v_op->>'type' = 'create_index' then
        v_index := v_op->>'index_name';
        if v_index is null or v_index !~ '^[a-z][a-z0-9_]{0,62}$' then raise exception 'Invalid index identifier'; end if;
        if coalesce(jsonb_typeof(v_op->'columns'), '') <> 'array' or jsonb_array_length(v_op->'columns') < 1 or jsonb_array_length(v_op->'columns') > 8 then
          raise exception 'Index must specify 1 to 8 columns';
        end if;
        v_columns := '';
        for v_col in select value from jsonb_array_elements(v_op->'columns') loop
          v_column := v_col #>> '{}';
          if v_column is null or v_column !~ '^[a-z][a-z0-9_]{0,62}$' then raise exception 'Invalid index column'; end if;
          v_columns := v_columns || case when v_columns = '' then '' else ', ' end || quote_ident(v_column);
        end loop;
        v_sql := 'create index if not exists ' || quote_ident(v_index) || ' on public.' || quote_ident(v_table) || ' (' || v_columns || ')';
        execute v_sql;
        v_summary := v_summary || jsonb_build_array(jsonb_build_object('type','create_index','table',v_table,'index',v_index));
      else
        raise exception 'Operation type is not permitted: %', coalesce(v_op->>'type','null');
      end if;
    end loop;
    insert into public.backend_hq_schema_execution_log(owner_user_id,operation_count,plan_summary,outcome)
    values(auth.uid(),v_count,jsonb_build_object('operations',v_summary),'success') returning id into v_log_id;
    return jsonb_build_object('success',true,'execution_id',v_log_id,'operations_executed',v_count,'summary',v_summary);
  exception when others then
    insert into public.backend_hq_schema_execution_log(owner_user_id,operation_count,plan_summary,outcome,error_message)
    values(auth.uid(),greatest(v_count,1),jsonb_build_object('operation_index',v_count,'partial_summary',v_summary),'failed',left(sqlerrm,1000)) returning id into v_log_id;
    return jsonb_build_object('success',false,'execution_id',v_log_id,'operations_executed',0,'error',left(sqlerrm,1000));
  end;
end;
$$;
revoke all on function public.backend_hq_execute_schema_plan(jsonb,text) from public, anon;
grant execute on function public.backend_hq_execute_schema_plan(jsonb,text) to authenticated;
comment on function public.backend_hq_execute_schema_plan(jsonb,text) is
'Founder-only structured schema executor. Allows CREATE TABLE, ADD COLUMN and CREATE INDEX using allowlisted identifiers, types and defaults. Never accepts raw SQL; no data writes, DROP, TRUNCATE, user-defined policies, functions or privilege changes. New tables receive RLS and a founder-only row policy by default.';
