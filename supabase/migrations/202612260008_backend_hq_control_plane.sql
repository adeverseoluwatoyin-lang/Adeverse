-- ADEVERSE Backend & Development HQ — secure control-plane metadata
-- This migration stores connection metadata only. OAuth tokens, API keys and
-- Supabase service-role credentials must remain in server-side secret storage.

create table if not exists public.backend_hq_integrations (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('supabase', 'github', 'vercel', 'openrouter', 'groq', 'other')),
  display_name text not null,
  connection_status text not null default 'not_connected'
    check (connection_status in ('not_connected', 'pending', 'connected', 'error')),
  account_label text,
  safe_metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(safe_metadata) = 'object'),
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_user_id, provider, display_name)
);

create table if not exists public.backend_hq_repositories (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  integration_id uuid references public.backend_hq_integrations(id) on delete set null,
  repository_full_name text not null,
  default_branch text,
  connection_status text not null default 'pending'
    check (connection_status in ('pending', 'connected', 'revoked', 'error')),
  safe_metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(safe_metadata) = 'object'),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_user_id, repository_full_name)
);

create table if not exists public.backend_hq_migration_ledger (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid references public.backend_hq_repositories(id) on delete set null,
  migration_key text not null,
  file_path text not null,
  checksum text,
  migration_status text not null default 'discovered'
    check (migration_status in ('discovered', 'reviewed', 'approved', 'applied', 'failed', 'rolled_back')),
  target_project_label text,
  execution_reference text,
  review_notes text,
  discovered_at timestamptz not null default now(),
  applied_at timestamptz,
  unique (owner_user_id, repository_id, migration_key)
);

create table if not exists public.backend_hq_audit_logs (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_reference text,
  outcome text not null default 'recorded'
    check (outcome in ('recorded', 'succeeded', 'failed', 'blocked', 'awaiting_approval')),
  summary text not null,
  details jsonb not null default '{}'::jsonb
    check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);

create index if not exists backend_hq_integrations_owner_idx
  on public.backend_hq_integrations (owner_user_id, created_at desc);
create index if not exists backend_hq_repositories_owner_idx
  on public.backend_hq_repositories (owner_user_id, created_at desc);
create index if not exists backend_hq_migrations_owner_idx
  on public.backend_hq_migration_ledger (owner_user_id, discovered_at desc);
create index if not exists backend_hq_audit_owner_idx
  on public.backend_hq_audit_logs (owner_user_id, created_at desc);

alter table public.backend_hq_integrations enable row level security;
alter table public.backend_hq_repositories enable row level security;
alter table public.backend_hq_migration_ledger enable row level security;
alter table public.backend_hq_audit_logs enable row level security;

revoke all on public.backend_hq_integrations from anon, authenticated;
revoke all on public.backend_hq_repositories from anon, authenticated;
revoke all on public.backend_hq_migration_ledger from anon, authenticated;
revoke all on public.backend_hq_audit_logs from anon, authenticated;

grant select on public.backend_hq_integrations to authenticated;
grant select on public.backend_hq_repositories to authenticated;
grant select on public.backend_hq_migration_ledger to authenticated;
grant select on public.backend_hq_audit_logs to authenticated;

drop policy if exists "Founder reads own backend HQ integrations" on public.backend_hq_integrations;
create policy "Founder reads own backend HQ integrations"
  on public.backend_hq_integrations for select to authenticated
  using (owner_user_id = auth.uid() and exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ));

drop policy if exists "Founder reads own backend HQ repositories" on public.backend_hq_repositories;
create policy "Founder reads own backend HQ repositories"
  on public.backend_hq_repositories for select to authenticated
  using (owner_user_id = auth.uid() and exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ));

drop policy if exists "Founder reads own backend HQ migration ledger" on public.backend_hq_migration_ledger;
create policy "Founder reads own backend HQ migration ledger"
  on public.backend_hq_migration_ledger for select to authenticated
  using (owner_user_id = auth.uid() and exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ));

drop policy if exists "Founder reads own backend HQ audit logs" on public.backend_hq_audit_logs;
create policy "Founder reads own backend HQ audit logs"
  on public.backend_hq_audit_logs for select to authenticated
  using (owner_user_id = auth.uid() and exists (
    select 1 from public.app_access a where a.user_id = auth.uid() and a.role = 'owner'
  ));

comment on table public.backend_hq_integrations is 'Non-secret integration metadata for ADEVERSE Backend HQ. Never store tokens or API keys here.';
comment on table public.backend_hq_repositories is 'Founder-owned repository connection metadata; credentials are stored outside this table.';
comment on table public.backend_hq_migration_ledger is 'Tracks discovered and approved repository migrations; it does not execute SQL.';
comment on table public.backend_hq_audit_logs is 'Founder-only audit history for privileged Backend HQ operations.';
