-- ADEVERSE migration 028: enforce owner-safe A&S record relationships
-- Run after migrations 022, 026 and 027.
-- Existing owner-only RLS remains the primary row-level access control.

create or replace function public.as_hq_check_owned_project_reference()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.project_id is not null and not exists (
    select 1
    from public.as_projects p
    where p.id = new.project_id
      and p.owner_id = new.owner_id
  ) then
    raise exception 'The linked project must belong to the same A&S workspace owner';
  end if;
  return new;
end;
$$;

create or replace function public.as_hq_check_owned_client_reference()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.client_id is not null and not exists (
    select 1
    from public.as_clients c
    where c.id = new.client_id
      and c.owner_id = new.owner_id
  ) then
    raise exception 'The linked client must belong to the same A&S workspace owner';
  end if;
  return new;
end;
$$;

drop trigger if exists as_projects_client_owner_check on public.as_projects;
create trigger as_projects_client_owner_check
before insert or update of client_id, owner_id
on public.as_projects
for each row execute function public.as_hq_check_owned_client_reference();

drop trigger if exists as_briefs_project_owner_check on public.as_creative_briefs;
create trigger as_briefs_project_owner_check
before insert or update of project_id, owner_id
on public.as_creative_briefs
for each row execute function public.as_hq_check_owned_project_reference();

drop trigger if exists as_finance_project_owner_check on public.as_finance_entries;
create trigger as_finance_project_owner_check
before insert or update of project_id, owner_id
on public.as_finance_entries
for each row execute function public.as_hq_check_owned_project_reference();

drop trigger if exists as_deliveries_project_owner_check on public.as_deliveries;
create trigger as_deliveries_project_owner_check
before insert or update of project_id, owner_id
on public.as_deliveries
for each row execute function public.as_hq_check_owned_project_reference();

drop trigger if exists as_assets_project_owner_check on public.as_assets;
create trigger as_assets_project_owner_check
before insert or update of project_id, owner_id
on public.as_assets
for each row execute function public.as_hq_check_owned_project_reference();

create or replace function public.as_hq_check_asset_storage_owner()
returns trigger
language plpgsql
security invoker
set search_path = public, storage
as $$
begin
  if new.storage_path is null
     or split_part(new.storage_path, '/', 1) <> new.owner_id::text then
    raise exception 'A&S asset storage path must be inside the owner's private folder';
  end if;

  if not exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'as-creations-files'
      and o.name = new.storage_path
  ) then
    raise exception 'The uploaded object was not found in the private A&S asset bucket';
  end if;

  return new;
end;
$$;

drop trigger if exists as_assets_storage_owner_check on public.as_assets;
create trigger as_assets_storage_owner_check
before insert or update of storage_path, owner_id
on public.as_assets
for each row execute function public.as_hq_check_asset_storage_owner();
