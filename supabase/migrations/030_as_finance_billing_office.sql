-- ADEVERSE migration 030: A&S Finance & Billing Office
-- Run after migrations 022-029 in Supabase SQL Editor.

create table if not exists public.as_billing_documents (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 document_type text not null check (document_type in ('Quotation','Invoice')),
 reference_no text not null,
 client_name text not null default '',
 issue_date date not null default current_date,
 due_date date,
 status text not null default 'Draft' check (status in ('Draft','Issued','Accepted','Part-paid','Paid','Overdue','Cancelled')),
 discount numeric(14,2) not null default 0 check (discount >= 0),
 tax_rate numeric(6,3) not null default 0 check (tax_rate >= 0 and tax_rate <= 100),
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id, reference_no)
);
create table if not exists public.as_billing_line_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 document_id uuid not null references public.as_billing_documents(id) on delete cascade,
 description text not null,
 quantity numeric(12,3) not null default 1 check (quantity > 0),
 unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.as_billing_payments (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 document_id uuid not null references public.as_billing_documents(id) on delete cascade,
 amount numeric(14,2) not null check (amount > 0),
 payment_date date not null default current_date,
 method text not null default 'Bank transfer',
 reference text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now()
);
alter table public.as_billing_documents enable row level security;
alter table public.as_billing_line_items enable row level security;
alter table public.as_billing_payments enable row level security;
drop policy if exists "Owner manages billing documents" on public.as_billing_documents;
create policy "Owner manages billing documents" on public.as_billing_documents for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists "Owner manages billing line items" on public.as_billing_line_items;
create policy "Owner manages billing line items" on public.as_billing_line_items for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop policy if exists "Owner manages billing payments" on public.as_billing_payments;
create policy "Owner manages billing payments" on public.as_billing_payments for all using(owner_id=auth.uid()) with check(owner_id=auth.uid());
drop trigger if exists as_billing_documents_updated_at on public.as_billing_documents;
create trigger as_billing_documents_updated_at before update on public.as_billing_documents for each row execute function public.as_hq_set_updated_at();
create index if not exists as_billing_documents_owner_date_idx on public.as_billing_documents(owner_id,issue_date desc);
create index if not exists as_billing_line_items_document_idx on public.as_billing_line_items(owner_id,document_id,sort_order);
create index if not exists as_billing_payments_document_idx on public.as_billing_payments(owner_id,document_id,payment_date desc);

create or replace function public.as_billing_check_document_owner()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if not exists(select 1 from public.as_billing_documents d where d.id=new.document_id and d.owner_id=new.owner_id) then
  raise exception 'Billing records must belong to a document in the same owner workspace';
 end if;
 return new;
end; $$;
drop trigger if exists as_billing_line_items_owner_check on public.as_billing_line_items;
create trigger as_billing_line_items_owner_check before insert or update of document_id,owner_id on public.as_billing_line_items for each row execute function public.as_billing_check_document_owner();
drop trigger if exists as_billing_payments_owner_check on public.as_billing_payments;
create trigger as_billing_payments_owner_check before insert or update of document_id,owner_id on public.as_billing_payments for each row execute function public.as_billing_check_document_owner();
