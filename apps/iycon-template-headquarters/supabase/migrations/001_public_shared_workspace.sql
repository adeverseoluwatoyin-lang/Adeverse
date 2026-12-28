-- IYCON Template Headquarters — public shared workspace
-- IMPORTANT: This app intentionally has NO sign-in gate. Anyone with the app URL
-- can read, create, edit and delete records and uploaded files. Do not store private data.
create extension if not exists pgcrypto;

create table if not exists public.iycon_hq_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null default '',
  content jsonb not null default '{}'::jsonb,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.iycon_hq_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  document_type text not null default 'document',
  content jsonb not null default '{}'::jsonb,
  status text not null default 'Draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.iycon_hq_people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  person_type text not null check (person_type in ('Executive','Member')),
  position text not null default '',
  unit text not null default '',
  biography text not null default '',
  tenure text not null default '',
  photo_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.iycon_hq_branding (
  id text primary key default 'default',
  organisation_name text not null default 'IYCON — Iwo Youth Community of Nigeria',
  motto text not null default 'ONE COMMUNITY. ONE VISION. ONE ORGANISED FUTURE.',
  primary_logo_url text not null default '',
  secondary_logo_url text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.iycon_hq_branding(id) values ('default') on conflict (id) do nothing;

alter table public.iycon_hq_templates enable row level security;
alter table public.iycon_hq_documents enable row level security;
alter table public.iycon_hq_people enable row level security;
alter table public.iycon_hq_branding enable row level security;

drop policy if exists "Public full access IYCON HQ templates" on public.iycon_hq_templates;
create policy "Public full access IYCON HQ templates" on public.iycon_hq_templates for all to anon, authenticated using (true) with check (true);
drop policy if exists "Public full access IYCON HQ documents" on public.iycon_hq_documents;
create policy "Public full access IYCON HQ documents" on public.iycon_hq_documents for all to anon, authenticated using (true) with check (true);
drop policy if exists "Public full access IYCON HQ people" on public.iycon_hq_people;
create policy "Public full access IYCON HQ people" on public.iycon_hq_people for all to anon, authenticated using (true) with check (true);
drop policy if exists "Public full access IYCON HQ branding" on public.iycon_hq_branding;
create policy "Public full access IYCON HQ branding" on public.iycon_hq_branding for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('iycon-hq-public', 'iycon-hq-public', true, 10485760, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read IYCON HQ media" on storage.objects;
create policy "Public read IYCON HQ media" on storage.objects for select to anon, authenticated using (bucket_id = 'iycon-hq-public');
drop policy if exists "Public upload IYCON HQ media" on storage.objects;
create policy "Public upload IYCON HQ media" on storage.objects for insert to anon, authenticated with check (bucket_id = 'iycon-hq-public');
drop policy if exists "Public update IYCON HQ media" on storage.objects;
create policy "Public update IYCON HQ media" on storage.objects for update to anon, authenticated using (bucket_id = 'iycon-hq-public') with check (bucket_id = 'iycon-hq-public');
drop policy if exists "Public delete IYCON HQ media" on storage.objects;
create policy "Public delete IYCON HQ media" on storage.objects for delete to anon, authenticated using (bucket_id = 'iycon-hq-public');

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.iycon_hq_templates to anon, authenticated;
grant select, insert, update, delete on public.iycon_hq_documents to anon, authenticated;
grant select, insert, update, delete on public.iycon_hq_people to anon, authenticated;
grant select, insert, update, delete on public.iycon_hq_branding to anon, authenticated;
