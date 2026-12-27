-- ADEVERSE GitHub App integration foundation
-- Stores installation metadata only. Short-lived installation tokens are generated server-side.
create table if not exists public.backend_hq_github_installations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  installation_id bigint not null unique,
  account_login text not null,
  account_type text not null default 'User',
  repository_selection text not null default 'selected',
  permissions jsonb not null default '{}'::jsonb,
  suspended_at timestamptz,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.backend_hq_github_audit (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  installation_id bigint,
  action text not null,
  outcome text not null check (outcome in ('success','denied','failed')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists backend_hq_github_installations_owner_idx
  on public.backend_hq_github_installations(owner_id);
create index if not exists backend_hq_github_audit_owner_created_idx
  on public.backend_hq_github_audit(owner_id, created_at desc);

alter table public.backend_hq_github_installations enable row level security;
alter table public.backend_hq_github_audit enable row level security;

drop policy if exists "Founder can read own GitHub installations" on public.backend_hq_github_installations;
create policy "Founder can read own GitHub installations"
  on public.backend_hq_github_installations for select to authenticated
  using (owner_id = auth.uid());

drop policy if exists "Founder can read own GitHub audit" on public.backend_hq_github_audit;
create policy "Founder can read own GitHub audit"
  on public.backend_hq_github_audit for select to authenticated
  using (owner_id = auth.uid());

revoke all on public.backend_hq_github_installations from anon, authenticated;
grant select on public.backend_hq_github_installations to authenticated;
revoke all on public.backend_hq_github_audit from anon, authenticated;
grant select on public.backend_hq_github_audit to authenticated;

comment on table public.backend_hq_github_installations is
  'GitHub App installation metadata only; never stores private keys or access tokens.';
comment on table public.backend_hq_github_audit is
  'Founder-scoped audit trail for ADEVERSE GitHub integration actions.';
