-- ADEVERSE Islamic Centre: private owner records for journal, worship planner and study notes.
-- Qur'an source text remains external/read-only; this table stores only the founder's personal records.
create table if not exists public.islamic_centre_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('journal','goals','prayer_checkins','bookmarks','sermon_drafts','reading_progress','study_notes')),
  record_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, record_type)
);
alter table public.islamic_centre_records enable row level security;
drop policy if exists "Founder manages own Islamic Centre records" on public.islamic_centre_records;
create policy "Founder manages own Islamic Centre records"
on public.islamic_centre_records for all to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());
create index if not exists islamic_centre_owner_idx on public.islamic_centre_records(owner_id, record_type);
create or replace function public.set_islamic_centre_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists islamic_centre_updated_at on public.islamic_centre_records;
create trigger islamic_centre_updated_at before update on public.islamic_centre_records
for each row execute function public.set_islamic_centre_updated_at();
