-- ADEVERSE migration 022: A&S Ifemide Creations HQ
-- Owner-private business workspace. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create or replace function public.as_hq_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create table if not exists public.as_clients (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null,
 phone text not null default '',
 email text not null default '',
 address text not null default '',
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.as_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 client_id uuid references public.as_clients(id) on delete set null,
 client_name text not null default '',
 title text not null,
 department text not null default 'Creative Management Office',
 service_type text not null default 'General creative project',
 description text not null default '',
 budget numeric(14,2) not null default 0,
 amount_paid numeric(14,2) not null default 0,
 due_date date,
 status text not null default 'Enquiry' check (status in ('Enquiry','Quoted','Approved','In progress','Review','Delivered','Completed','On hold','Cancelled')),
 priority text not null default 'Normal' check (priority in ('Low','Normal','High','Urgent')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.as_creative_briefs (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 client_name text not null default '',
 title text not null,
 studio text not null default 'Project & Proposal Writing Studio',
 brief_type text not null default 'Creative brief',
 objectives text not null default '',
 audience text not null default '',
 requirements text not null default '',
 deliverables text not null default '',
 deadline date,
 status text not null default 'Draft',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.as_office_records (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 reference_no text not null,
 record_type text not null default 'Correspondence',
 subject text not null,
 direction text not null default 'Internal' check (direction in ('Incoming','Outgoing','Internal')),
 correspondent text not null default '',
 record_date date not null default current_date,
 status text not null default 'Open',
 details text not null default '',
 decision text not null default '',
 follow_up_date date,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id, reference_no)
);
create table if not exists public.as_finance_entries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 client_name text not null default '',
 entry_type text not null check (entry_type in ('Quotation','Invoice','Receipt','Payment','Expense','Income')),
 reference_no text not null,
 description text not null default '',
 amount numeric(14,2) not null default 0,
 entry_date date not null default current_date,
 status text not null default 'Draft',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner_id, reference_no)
);
create table if not exists public.as_deliveries (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 client_name text not null default '',
 title text not null,
 delivery_method text not null default 'Digital',
 delivery_reference text not null default '',
 delivered_at timestamptz,
 status text not null default 'Preparing',
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.as_templates (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 category text not null default 'Proposal',
 content text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
 foreach t in array array['as_clients','as_projects','as_creative_briefs','as_office_records','as_finance_entries','as_deliveries','as_templates'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists "Owner manages own rows" on public.%I',t);
  execute format('create policy "Owner manages own rows" on public.%I for all using (owner_id = auth.uid()) with check (owner_id = auth.uid())',t);
  execute format('drop trigger if exists set_updated_at on public.%I',t);
  execute format('create trigger set_updated_at before update on public.%I for each row execute function public.as_hq_set_updated_at()',t);
 end loop;
end $$;

create index if not exists as_projects_owner_created_idx on public.as_projects(owner_id, created_at desc);
create index if not exists as_projects_owner_status_idx on public.as_projects(owner_id, status);
create index if not exists as_clients_owner_name_idx on public.as_clients(owner_id, name);
create index if not exists as_office_records_owner_date_idx on public.as_office_records(owner_id, record_date desc);
create index if not exists as_finance_owner_date_idx on public.as_finance_entries(owner_id, entry_date desc);
create index if not exists as_briefs_owner_created_idx on public.as_creative_briefs(owner_id, created_at desc);
create index if not exists as_deliveries_owner_created_idx on public.as_deliveries(owner_id, created_at desc);


-- CREATIVE ASSET LIBRARY
create table if not exists public.as_assets (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 title text not null,
 file_name text not null,
 storage_path text not null unique,
 mime_type text not null default 'application/octet-stream',
 file_size bigint not null default 0,
 category text not null default 'Project file',
 created_at timestamptz not null default now()
);
alter table public.as_assets enable row level security;
drop policy if exists "Owner manages own rows" on public.as_assets;
create policy "Owner manages own rows" on public.as_assets
 for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists as_assets_owner_created_idx
 on public.as_assets(owner_id, created_at desc);

-- Private object bucket for original project and client deliverable files.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
 'as-creations-files',
 'as-creations-files',
 false,
 52428800,
 array[
  'image/png','image/jpeg','image/webp','image/gif',
  'application/pdf','text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'video/mp4','video/webm','audio/mpeg','audio/mp4'
 ]
)
on conflict (id) do update set
 public=false,
 file_size_limit=52428800,
 allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "A&S owners upload own files" on storage.objects;
create policy "A&S owners upload own files"
on storage.objects for insert to authenticated
with check (
 bucket_id='as-creations-files'
 and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "A&S owners read own files" on storage.objects;
create policy "A&S owners read own files"
on storage.objects for select to authenticated
using (
 bucket_id='as-creations-files'
 and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "A&S owners update own files" on storage.objects;
create policy "A&S owners update own files"
on storage.objects for update to authenticated
using (
 bucket_id='as-creations-files'
 and (storage.foldername(name))[1]=auth.uid()::text
)
with check (
 bucket_id='as-creations-files'
 and (storage.foldername(name))[1]=auth.uid()::text
);

drop policy if exists "A&S owners delete own files" on storage.objects;
create policy "A&S owners delete own files"
on storage.objects for delete to authenticated
using (
 bucket_id='as-creations-files'
 and (storage.foldername(name))[1]=auth.uid()::text
);


-- Enforce same-owner relationships between linked business records.
create or replace function public.as_hq_enforce_owner_links()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
 if tg_table_name = 'as_projects' then
  if new.client_id is not null and not exists (
   select 1 from public.as_clients c where c.id=new.client_id and c.owner_id=new.owner_id
  ) then raise exception 'Client must belong to the same A&S workspace owner'; end if;
 elsif tg_table_name in ('as_creative_briefs','as_finance_entries','as_deliveries','as_assets') then
  if new.project_id is not null and not exists (
   select 1 from public.as_projects p where p.id=new.project_id and p.owner_id=new.owner_id
  ) then raise exception 'Project must belong to the same A&S workspace owner'; end if;
 end if;
 return new;
end;
$$;

drop trigger if exists as_projects_owner_link_check on public.as_projects;
create trigger as_projects_owner_link_check before insert or update of client_id, owner_id
on public.as_projects for each row execute function public.as_hq_enforce_owner_links();

drop trigger if exists as_briefs_owner_link_check on public.as_creative_briefs;
create trigger as_briefs_owner_link_check before insert or update of project_id, owner_id
on public.as_creative_briefs for each row execute function public.as_hq_enforce_owner_links();

drop trigger if exists as_finance_owner_link_check on public.as_finance_entries;
create trigger as_finance_owner_link_check before insert or update of project_id, owner_id
on public.as_finance_entries for each row execute function public.as_hq_enforce_owner_links();

drop trigger if exists as_deliveries_owner_link_check on public.as_deliveries;
create trigger as_deliveries_owner_link_check before insert or update of project_id, owner_id
on public.as_deliveries for each row execute function public.as_hq_enforce_owner_links();

drop trigger if exists as_assets_owner_link_check on public.as_assets;
create trigger as_assets_owner_link_check before insert or update of project_id, owner_id
on public.as_assets for each row execute function public.as_hq_enforce_owner_links();
