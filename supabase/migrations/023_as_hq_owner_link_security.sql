-- ADEVERSE migration 023: A&S HQ cross-owner relationship protection
-- Migration 022 is already applied. Run this follow-up once in Supabase SQL Editor.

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

-- Keep the private bucket restrictions aligned with the original migration.
update storage.buckets
set public=false, file_size_limit=52428800
where id='as-creations-files';
