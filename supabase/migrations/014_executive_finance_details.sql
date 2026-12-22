-- ADEVERSE Personal Executive Office: richer private finance records
-- Run once in Supabase SQL Editor. Existing records remain intact.

alter table public.executive_office_records
  add column if not exists finance_direction text
    check (finance_direction is null or finance_direction in ('income','expense')),
  add column if not exists finance_category text,
  add column if not exists payment_method text,
  add column if not exists reference_note text;

create index if not exists executive_office_finance_owner_idx
  on public.executive_office_records (owner_id, finance_direction, created_at desc)
  where record_type = 'finance';

