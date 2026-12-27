-- ADEVERSE Backend HQ: private SQL review receipt ledger
-- Stores review metadata and a SHA-256 fingerprint, never the SQL draft itself.

create table if not exists public.backend_hq_sql_reviews (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  draft_sha256 text not null check (draft_sha256 ~ '^[0-9a-f]{64}$'),
  statement_count integer not null check (statement_count between 0 and 500),
  risk_level text not null check (risk_level in ('low', 'moderate', 'high', 'critical')),
  findings jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint backend_hq_sql_review_findings_array check (jsonb_typeof(findings) = 'array')
);

create index if not exists backend_hq_sql_reviews_owner_created_idx
  on public.backend_hq_sql_reviews (owner_user_id, created_at desc);

alter table public.backend_hq_sql_reviews enable row level security;
alter table public.backend_hq_sql_reviews force row level security;

revoke all on public.backend_hq_sql_reviews from anon, authenticated;
grant select on public.backend_hq_sql_reviews to authenticated;

drop policy if exists "Founder reads own SQL review receipts" on public.backend_hq_sql_reviews;
create policy "Founder reads own SQL review receipts"
  on public.backend_hq_sql_reviews
  for select to authenticated
  using (
    owner_user_id = auth.uid()
    and exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  );

create or replace function public.backend_hq_record_sql_review(
  p_draft_sha256 text,
  p_statement_count integer,
  p_risk_level text,
  p_findings jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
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

  if p_draft_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'A valid SHA-256 draft fingerprint is required';
  end if;
  if p_statement_count < 0 or p_statement_count > 500 then
    raise exception 'Statement count is outside the permitted range';
  end if;
  if p_risk_level not in ('low', 'moderate', 'high', 'critical') then
    raise exception 'Invalid SQL review risk level';
  end if;
  if coalesce(jsonb_typeof(p_findings), '') <> 'array'
     or octet_length(p_findings::text) > 10000 then
    raise exception 'Review findings must be an array under 10 KB';
  end if;

  insert into public.backend_hq_sql_reviews (
    owner_user_id, draft_sha256, statement_count, risk_level, findings
  ) values (
    auth.uid(), p_draft_sha256, p_statement_count, p_risk_level, p_findings
  ) returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.backend_hq_record_sql_review(text, integer, text, jsonb) from public, anon;
grant execute on function public.backend_hq_record_sql_review(text, integer, text, jsonb) to authenticated;

comment on table public.backend_hq_sql_reviews is
  'Founder-only SQL review receipts. Stores a draft hash and analysis metadata, never raw SQL.';
