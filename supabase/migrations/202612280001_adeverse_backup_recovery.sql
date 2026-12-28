-- ADEVERSE Backup & Recovery: owner-private recovery runbook metadata.
-- This records configuration and verification evidence; it does not create backups.
create table if not exists public.adeverse_backup_recovery (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  responsible_owner text not null default 'Founder',
  backup_provider text not null default 'Not connected',
  backup_frequency text not null default 'To be configured',
  retention_window text not null default 'To be configured',
  last_verified_date date,
  recovery_notes text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.adeverse_backup_recovery enable row level security;
alter table public.adeverse_backup_recovery force row level security;

drop policy if exists "Owners manage their recovery runbook" on public.adeverse_backup_recovery;
create policy "Owners manage their recovery runbook"
  on public.adeverse_backup_recovery
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

revoke all on public.adeverse_backup_recovery from anon;
grant select, insert, update, delete on public.adeverse_backup_recovery to authenticated;

comment on table public.adeverse_backup_recovery is
  'Owner-private backup configuration and recovery verification register. Not a backup provider or snapshot store.';
