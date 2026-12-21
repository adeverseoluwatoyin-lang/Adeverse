-- Private founder portrait storage for ADEVERSE
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('owner-identity', 'owner-identity', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880;

drop policy if exists "Founder manages own identity photos" on storage.objects;
create policy "Founder manages own identity photos"
on storage.objects for all to authenticated
using (bucket_id = 'owner-identity' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'owner-identity' and (storage.foldername(name))[1] = auth.uid()::text);
