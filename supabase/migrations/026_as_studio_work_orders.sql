-- ADEVERSE migration 026: A&S studio work orders
-- Run after migrations 022 and 023 in Supabase SQL Editor.
create table if not exists public.as_studio_work_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 project_id uuid references public.as_projects(id) on delete set null,
 studio text not null check (studio in (
  'Creative Management Office','Graphics Design Studio','Celebration Studio',
  'Video Production Studio','Project & Proposal Writing Studio','Client Delivery Centre'
 )),
 work_type text not null default 'General task',
 title text not null,
 description text not null default '',
 status text not null default 'Planned' check (status in ('Planned','In progress','In review','Blocked','Completed','Cancelled')),
 priority text not null default 'Normal' check (priority in ('Low','Normal','High','Urgent')),
 due_date date,
 notes text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.as_studio_work_items enable row level security;
drop policy if exists "Owner manages own studio work items" on public.as_studio_work_items;
create policy "Owner manages own studio work items" on public.as_studio_work_items
 for all using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop trigger if exists as_studio_work_items_updated_at on public.as_studio_work_items;
create trigger as_studio_work_items_updated_at before update on public.as_studio_work_items
 for each row execute function public.as_hq_set_updated_at();
create index if not exists as_studio_work_items_owner_studio_status_idx
 on public.as_studio_work_items(owner_id,studio,status,created_at desc);
create index if not exists as_studio_work_items_owner_project_idx
 on public.as_studio_work_items(owner_id,project_id);
create or replace function public.as_hq_check_studio_work_item_project()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if new.project_id is not null and not exists(
  select 1 from public.as_projects p where p.id=new.project_id and p.owner_id=new.owner_id
 ) then raise exception 'Project must belong to the same A&S workspace owner'; end if;
 return new;
end; $$;
drop trigger if exists as_studio_work_items_project_owner_check on public.as_studio_work_items;
create trigger as_studio_work_items_project_owner_check before insert or update of project_id,owner_id
 on public.as_studio_work_items for each row execute function public.as_hq_check_studio_work_item_project();
