-- ADEVERSE Personal Executive Office: private owner records
-- Run once in Supabase SQL Editor. No guest access is created or enabled.

create table if not exists public.executive_office_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in (
    'task','appointment','project','correspondence','finance','decision','document'
  )),
  title text not null check (char_length(trim(title)) between 1 and 140),
  details text,
  status text not null default 'planned' check (status in (
    'planned','in_progress','pending','completed','archived'
  )),
  due_at timestamptz,
  amount numeric(14,2) check (amount is null or amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists executive_office_records_owner_created_idx
  on public.executive_office_records (owner_id, created_at desc);
create index if not exists executive_office_records_owner_type_idx
  on public.executive_office_records (owner_id, record_type, created_at desc);

alter table public.executive_office_records enable row level security;
revoke all on public.executive_office_records from anon;
grant select, insert, update, delete on public.executive_office_records to authenticated;

drop policy if exists "Founder reads own executive records" on public.executive_office_records;
create policy "Founder reads own executive records"
  on public.executive_office_records for select to authenticated
  using (auth.uid() = owner_id);

drop policy if exists "Founder creates own executive records" on public.executive_office_records;
create policy "Founder creates own executive records"
  on public.executive_office_records for insert to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Founder updates own executive records" on public.executive_office_records;
create policy "Founder updates own executive records"
  on public.executive_office_records for update to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "Founder deletes own executive records" on public.executive_office_records;
create policy "Founder deletes own executive records"
  on public.executive_office_records for delete to authenticated
  using (auth.uid() = owner_id);

create or replace function public.set_executive_office_record_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists executive_office_records_updated_at on public.executive_office_records;
create trigger executive_office_records_updated_at
before update on public.executive_office_records
for each row execute function public.set_executive_office_record_updated_at();
