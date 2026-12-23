-- ADEVERSE migration 020: private Personal Document & Template Headquarters
create table if not exists public.personal_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 240),
  category text not null default 'Other',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists personal_documents_owner_updated_idx
  on public.personal_documents(owner_id, updated_at desc);
alter table public.personal_documents enable row level security;
drop policy if exists "Owners can read personal documents" on public.personal_documents;
create policy "Owners can read personal documents" on public.personal_documents
  for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners can create personal documents" on public.personal_documents;
create policy "Owners can create personal documents" on public.personal_documents
  for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners can update personal documents" on public.personal_documents;
create policy "Owners can update personal documents" on public.personal_documents
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete personal documents" on public.personal_documents;
create policy "Owners can delete personal documents" on public.personal_documents
  for delete to authenticated using (auth.uid() = owner_id);
create or replace function public.set_personal_documents_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists personal_documents_updated_at on public.personal_documents;
create trigger personal_documents_updated_at before update on public.personal_documents
for each row execute function public.set_personal_documents_updated_at();

alter table public.personal_documents add column if not exists design_settings jsonb not null default '{"accent":"#245b99","font":"Georgia","fontSize":"12","pageSize":"A4","layout":"classic","showQr":false,"qrValue":""}'::jsonb;

-- Owner-managed reusable templates for the Personal Document & Template Headquarters.
create table if not exists public.personal_document_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 180),
  category text not null default 'Other',
  content text not null default '',
  design_settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists personal_document_templates_owner_created_idx
  on public.personal_document_templates(owner_id, created_at desc);
alter table public.personal_document_templates enable row level security;
drop policy if exists "Owners can read personal document templates" on public.personal_document_templates;
create policy "Owners can read personal document templates" on public.personal_document_templates
  for select to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owners can create personal document templates" on public.personal_document_templates;
create policy "Owners can create personal document templates" on public.personal_document_templates
  for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "Owners can update personal document templates" on public.personal_document_templates;
create policy "Owners can update personal document templates" on public.personal_document_templates
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "Owners can delete personal document templates" on public.personal_document_templates;
create policy "Owners can delete personal document templates" on public.personal_document_templates
  for delete to authenticated using (auth.uid() = owner_id);
create or replace function public.set_personal_document_templates_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists personal_document_templates_updated_at on public.personal_document_templates;
create trigger personal_document_templates_updated_at before update on public.personal_document_templates
for each row execute function public.set_personal_document_templates_updated_at();
