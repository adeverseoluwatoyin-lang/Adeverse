-- ADEVERSE Personal Gallery: private owner-only photo/video archive.
-- Apply in the Supabase SQL Editor. Files remain private in Supabase Storage.
create table if not exists public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 70),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, name)
);
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  album_id uuid references public.gallery_albums(id) on delete set null,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null check (mime_type like 'image/%' or mime_type like 'video/%'),
  file_size bigint not null default 0 check (file_size >= 0),
  caption text,
  notes text,
  tags text[] not null default '{}',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.gallery_albums enable row level security;
alter table public.gallery_items enable row level security;
drop policy if exists "Owner manages own gallery albums" on public.gallery_albums;
create policy "Owner manages own gallery albums" on public.gallery_albums
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owner manages own gallery items" on public.gallery_items;
create policy "Owner manages own gallery items" on public.gallery_items
for all to authenticated using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and (
    album_id is null or exists (
      select 1 from public.gallery_albums a where a.id = album_id and a.owner_id = auth.uid()
    )
  )
);
create index if not exists gallery_items_owner_created_idx on public.gallery_items(owner_id, created_at desc);
create index if not exists gallery_items_owner_album_idx on public.gallery_items(owner_id, album_id);
create index if not exists gallery_items_owner_favourite_idx on public.gallery_items(owner_id, is_favorite) where is_favorite = true;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('personal-gallery', 'personal-gallery', false, 104857600,
  array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = 104857600,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Owner manages own personal gallery files" on storage.objects;
create policy "Owner manages own personal gallery files" on storage.objects
for all to authenticated using (
  bucket_id = 'personal-gallery' and (storage.foldername(name))[1] = auth.uid()::text
) with check (
  bucket_id = 'personal-gallery' and (storage.foldername(name))[1] = auth.uid()::text
);
