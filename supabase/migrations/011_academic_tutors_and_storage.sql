-- ADEVERSE Academic Office: tutor cloud records and private file storage
-- Safe to run more than once. Does not delete existing records.

alter table public.academic_office_records
  drop constraint if exists academic_office_records_record_type_check;

alter table public.academic_office_records
  add constraint academic_office_records_record_type_check
  check (record_type in (
    'courses','tasks','team','journal','events','resources','reports',
    'presentations','attendance','assessments','tutors','tutorial_slots'
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'academic-office-files',
  'academic-office-files',
  false,
  104857600,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain','text/csv',
    'image/jpeg','image/png','image/webp',
    'video/mp4','video/webm'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Academic owner uploads own files" on storage.objects;
create policy "Academic owner uploads own files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'academic-office-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Academic owner reads own files" on storage.objects;
create policy "Academic owner reads own files"
on storage.objects for select to authenticated
using (
  bucket_id = 'academic-office-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Academic owner updates own files" on storage.objects;
create policy "Academic owner updates own files"
on storage.objects for update to authenticated
using (
  bucket_id = 'academic-office-files'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'academic-office-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Academic owner deletes own files" on storage.objects;
create policy "Academic owner deletes own files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'academic-office-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);
