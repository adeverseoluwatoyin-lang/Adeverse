-- ADEVERSE Personal Gallery: private media metadata and private Storage bucket
create table if not exists public.adeverse_gallery_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  caption text,
  album_name text not null default 'Unsorted',
  is_favourite boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.adeverse_gallery_items enable row level security;
drop policy if exists "Owners manage their gallery items" on public.adeverse_gallery_items;
create policy "Owners manage their gallery items" on public.adeverse_gallery_items
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists adeverse_gallery_items_owner_created_idx
on public.adeverse_gallery_items(owner_id, created_at desc);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('adeverse-personal-gallery','adeverse-personal-gallery',false,524288000,
array['image/jpeg','image/png','image/webp','image/gif','image/heic','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=false;

drop policy if exists "Owners upload personal gallery media" on storage.objects;
create policy "Owners upload personal gallery media" on storage.objects
for insert to authenticated with check (bucket_id='adeverse-personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners read personal gallery media" on storage.objects;
create policy "Owners read personal gallery media" on storage.objects
for select to authenticated using (bucket_id='adeverse-personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners delete personal gallery media" on storage.objects;
create policy "Owners delete personal gallery media" on storage.objects
for delete to authenticated using (bucket_id='adeverse-personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
