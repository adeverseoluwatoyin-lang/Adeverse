-- ADEVERSE creative shared gallery and resumable photo projects
create table if not exists public.personal_gallery_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 file_name text not null,
 storage_path text not null,
 mime_type text not null,
 file_size bigint not null default 0,
 source_workspace text not null default 'personal',
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint personal_gallery_items_workspace_check check (source_workspace in ('personal','photo_editor','video_editor'))
);
create index if not exists personal_gallery_items_owner_created_idx on public.personal_gallery_items(owner_id, created_at desc);
alter table public.personal_gallery_items enable row level security;
drop policy if exists "Owners manage their gallery items" on public.personal_gallery_items;
create policy "Owners manage their gallery items" on public.personal_gallery_items
 for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table if not exists public.photo_editing_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 status text not null default 'draft',
 editor_state jsonb not null default '{}'::jsonb,
 source_gallery_item_id uuid references public.personal_gallery_items(id) on delete set null,
 last_saved_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint photo_editing_projects_status_check check (status in ('draft','completed'))
);
create index if not exists photo_editing_projects_owner_updated_idx on public.photo_editing_projects(owner_id, updated_at desc);
alter table public.photo_editing_projects enable row level security;
drop policy if exists "Owners manage their photo projects" on public.photo_editing_projects;
create policy "Owners manage their photo projects" on public.photo_editing_projects
 for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('personal-gallery','personal-gallery',false,524288000,array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/wav','audio/webm'])
on conflict (id) do update set public=false,file_size_limit=524288000,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Owners upload personal gallery files" on storage.objects;
create policy "Owners upload personal gallery files" on storage.objects for insert to authenticated
 with check (bucket_id='personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners read personal gallery files" on storage.objects;
create policy "Owners read personal gallery files" on storage.objects for select to authenticated
 using (bucket_id='personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners update personal gallery files" on storage.objects;
create policy "Owners update personal gallery files" on storage.objects for update to authenticated
 using (bucket_id='personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text)
 with check (bucket_id='personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Owners delete personal gallery files" on storage.objects;
create policy "Owners delete personal gallery files" on storage.objects for delete to authenticated
 using (bucket_id='personal-gallery' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function public.adeverse_touch_creative_updated_at()
returns trigger language plpgsql set search_path=public as $$
begin new.updated_at=now(); return new; end $$;
drop trigger if exists personal_gallery_items_touch_updated_at on public.personal_gallery_items;
create trigger personal_gallery_items_touch_updated_at before update on public.personal_gallery_items
 for each row execute function public.adeverse_touch_creative_updated_at();
drop trigger if exists photo_editing_projects_touch_updated_at on public.photo_editing_projects;
create trigger photo_editing_projects_touch_updated_at before update on public.photo_editing_projects
 for each row execute function public.adeverse_touch_creative_updated_at();
