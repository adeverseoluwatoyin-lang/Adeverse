-- ADEVERSE Academic Director's Office cloud records
-- Safe, non-destructive migration. Existing browser records are imported by the app on first cloud load.

create table if not exists public.academic_office_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in (
    'courses','tasks','team','journal','events','resources',
    'reports','presentations','attendance','assessments'
  )),
  record_data jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint academic_office_records_owner_type_unique unique (owner_id, record_type)
);

create index if not exists academic_office_records_owner_updated_idx
  on public.academic_office_records (owner_id, updated_at desc);

alter table public.academic_office_records enable row level security;
revoke all on public.academic_office_records from anon;
grant select, insert, update, delete on public.academic_office_records to authenticated;

drop policy if exists "Founder reads own academic records" on public.academic_office_records;
create policy "Founder reads own academic records"
  on public.academic_office_records for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Founder creates own academic records" on public.academic_office_records;
create policy "Founder creates own academic records"
  on public.academic_office_records for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Founder updates own academic records" on public.academic_office_records;
create policy "Founder updates own academic records"
  on public.academic_office_records for update to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Founder deletes own academic records" on public.academic_office_records;
create policy "Founder deletes own academic records"
  on public.academic_office_records for delete to authenticated
  using (auth.uid() = owner_id);

create or replace function public.set_academic_office_record_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists academic_office_records_updated_at on public.academic_office_records;
create trigger academic_office_records_updated_at
before update on public.academic_office_records
for each row execute function public.set_academic_office_record_updated_at();
