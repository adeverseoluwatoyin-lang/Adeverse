-- ADEVERSE Personal Executive Office: document storage and richer work tracking
-- Run once in Supabase SQL Editor. All objects remain owner-private.

alter table public.executive_office_records
  add column if not exists priority text not null default 'normal'
    check (priority in ('low','normal','high','urgent')),
  add column if not exists progress integer not null default 0
    check (progress between 0 and 100),
  add column if not exists file_path text,
  add column if not exists file_name text,
  add column if not exists file_mime_type text,
  add column if not exists file_size bigint;

create index if not exists executive_office_due_idx
  on public.executive_office_records(owner_id, due_at)
  where due_at is not null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'executive-office-files','executive-office-files',false,20971520,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain','text/csv','image/jpeg','image/png','image/webp']
)
on conflict (id) do update set public=false, file_size_limit=20971520;

drop policy if exists "Founder manages own executive files" on storage.objects;
create policy "Founder manages own executive files"
on storage.objects for all to authenticated
using (bucket_id='executive-office-files' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='executive-office-files' and (storage.foldername(name))[1]=auth.uid()::text);
