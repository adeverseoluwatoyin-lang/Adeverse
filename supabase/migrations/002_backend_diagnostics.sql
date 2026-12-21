-- ADEVERSE Backend Operations: owner-only diagnostic history
-- Requires public.app_access to exist before this migration is applied.

create table if not exists public.backend_diagnostic_runs (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  overall_status text not null check (overall_status in ('healthy', 'warning', 'attention')),
  passed_count integer not null default 0 check (passed_count >= 0),
  warning_count integer not null default 0 check (warning_count >= 0),
  failed_count integer not null default 0 check (failed_count >= 0),
  skipped_count integer not null default 0 check (skipped_count >= 0),
  checks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint backend_diagnostic_checks_array check (jsonb_typeof(checks) = 'array')
);

create index if not exists backend_diagnostic_runs_owner_created_idx
  on public.backend_diagnostic_runs (owner_user_id, created_at desc);

alter table public.backend_diagnostic_runs enable row level security;

revoke all on public.backend_diagnostic_runs from anon;
revoke insert, update, delete on public.backend_diagnostic_runs from authenticated;
grant select on public.backend_diagnostic_runs to authenticated;

drop policy if exists "Owner reads own backend diagnostics" on public.backend_diagnostic_runs;
create policy "Owner reads own backend diagnostics"
  on public.backend_diagnostic_runs
  for select
  to authenticated
  using (
    owner_user_id = auth.uid()
    and exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  );

create or replace function public.record_backend_diagnostic(
  p_overall_status text,
  p_passed_count integer,
  p_warning_count integer,
  p_failed_count integer,
  p_skipped_count integer,
  p_checks jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.app_access a
    where a.user_id = auth.uid() and a.role = 'owner'
  ) then
    raise exception 'Founder access required' using errcode = '42501';
  end if;

  if p_overall_status not in ('healthy', 'warning', 'attention') then
    raise exception 'Invalid diagnostic status';
  end if;

  if coalesce(jsonb_typeof(p_checks), '') <> 'array'
     or octet_length(p_checks::text) > 20000 then
    raise exception 'Diagnostic payload must be an array under 20 KB';
  end if;

  if least(p_passed_count, p_warning_count, p_failed_count, p_skipped_count) < 0 then
    raise exception 'Diagnostic counts cannot be negative';
  end if;

  insert into public.backend_diagnostic_runs (
    owner_user_id, overall_status, passed_count, warning_count,
    failed_count, skipped_count, checks
  ) values (
    auth.uid(), p_overall_status, p_passed_count, p_warning_count,
    p_failed_count, p_skipped_count, p_checks
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.record_backend_diagnostic(text, integer, integer, integer, integer, jsonb) from public;
grant execute on function public.record_backend_diagnostic(text, integer, integer, integer, integer, jsonb) to authenticated;
