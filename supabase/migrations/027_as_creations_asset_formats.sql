-- ADEVERSE migration 027: extend A&S creative asset formats
-- Run after migrations 022 and 026 in Supabase SQL Editor.
-- Keeps the existing private bucket and owner-folder policies intact.
update storage.buckets
set
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'image/png','image/jpeg','image/webp','image/gif','image/svg+xml',
    'application/pdf','text/plain','application/zip','application/x-zip-compressed',
    'application/postscript','application/illustrator',
    'application/vnd.adobe.photoshop','application/x-photoshop',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'video/mp4','video/webm','video/quicktime','video/x-msvideo',
    'audio/mpeg','audio/mp4','audio/wav','audio/x-wav'
  ]
where id = 'as-creations-files';

do $$
begin
  if not exists (select 1 from storage.buckets where id = 'as-creations-files') then
    raise exception 'A&S private asset bucket is missing. Run migration 022 before migration 027.';
  end if;
end $$;
