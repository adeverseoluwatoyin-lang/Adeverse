-- ADEVERSE migration 029: A&S client relationship management
-- Run after migrations 022-028 in Supabase SQL Editor.

alter table public.as_clients
  add column if not exists relationship_stage text not null default 'Lead',
  add column if not exists lead_source text not null default 'Direct enquiry',
  add column if not exists next_follow_up date,
  add column if not exists last_contacted_at timestamptz;

alter table public.as_clients
  drop constraint if exists as_clients_relationship_stage_check;
alter table public.as_clients
  add constraint as_clients_relationship_stage_check
  check (relationship_stage in (
    'Lead','Contacted','Qualified','Proposal sent',
    'Active client','Repeat client','Inactive','Lost'
  ));

create table if not exists public.as_client_interactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.as_clients(id) on delete cascade,
  interaction_type text not null default 'Call'
    check (interaction_type in ('Call','WhatsApp','Email','Meeting','Visit','Proposal','Support','Other')),
  subject text not null,
  notes text not null default '',
  outcome text not null default '',
  occurred_at timestamptz not null default now(),
  follow_up_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.as_client_interactions enable row level security;
drop policy if exists "Owner manages own client interactions" on public.as_client_interactions;
create policy "Owner manages own client interactions"
on public.as_client_interactions
for all using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop trigger if exists as_client_interactions_updated_at on public.as_client_interactions;
create trigger as_client_interactions_updated_at
before update on public.as_client_interactions
for each row execute function public.as_hq_set_updated_at();

create index if not exists as_clients_owner_stage_followup_idx
on public.as_clients(owner_id, relationship_stage, next_follow_up);
create index if not exists as_client_interactions_owner_client_date_idx
on public.as_client_interactions(owner_id, client_id, occurred_at desc);

create or replace function public.as_hq_check_client_interaction_owner()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.as_clients c
    where c.id = new.client_id and c.owner_id = new.owner_id
  ) then
    raise exception 'Client interaction must belong to a client in the same A&S workspace';
  end if;
  return new;
end;
$$;

drop trigger if exists as_client_interactions_owner_check on public.as_client_interactions;
create trigger as_client_interactions_owner_check
before insert or update of client_id, owner_id
on public.as_client_interactions
for each row execute function public.as_hq_check_client_interaction_owner();
