-- ADEVERSE Personal Memories: attach private Personal Gallery images to life records
create table if not exists public.adeverse_life_memory_media (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  memory_id uuid not null references public.adeverse_life_memories(id) on delete cascade,
  gallery_item_id uuid not null references public.adeverse_gallery_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint adeverse_life_memory_media_unique unique(memory_id, gallery_item_id)
);

alter table public.adeverse_life_memory_media enable row level security;

drop policy if exists "Owners read pinned life memory images" on public.adeverse_life_memory_media;
create policy "Owners read pinned life memory images"
on public.adeverse_life_memory_media for select to authenticated
using (
  owner_id = auth.uid()
  and exists (select 1 from public.adeverse_life_memories m where m.id = memory_id and m.owner_id = auth.uid())
  and exists (select 1 from public.adeverse_gallery_items g where g.id = gallery_item_id and g.owner_id = auth.uid())
);

drop policy if exists "Owners attach gallery images to life memories" on public.adeverse_life_memory_media;
create policy "Owners attach gallery images to life memories"
on public.adeverse_life_memory_media for insert to authenticated
with check (
  owner_id = auth.uid()
  and exists (select 1 from public.adeverse_life_memories m where m.id = memory_id and m.owner_id = auth.uid())
  and exists (select 1 from public.adeverse_gallery_items g where g.id = gallery_item_id and g.owner_id = auth.uid() and g.mime_type like 'image/%')
);

drop policy if exists "Owners remove pinned life memory images" on public.adeverse_life_memory_media;
create policy "Owners remove pinned life memory images"
on public.adeverse_life_memory_media for delete to authenticated
using (
  owner_id = auth.uid()
  and exists (select 1 from public.adeverse_life_memories m where m.id = memory_id and m.owner_id = auth.uid())
);

create index if not exists adeverse_life_memory_media_owner_memory_idx
on public.adeverse_life_memory_media(owner_id, memory_id);
