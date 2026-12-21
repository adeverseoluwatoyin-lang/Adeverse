-- ADEVERSE Guest Network secure invitation lifecycle foundation
-- Trusted Edge Functions (service role only) will write token hashes, grants and events.
-- This migration does NOT activate guest access to private departments by itself.

create table if not exists public.guest_invitation_tokens (
  invitation_id uuid primary key references public.guest_invitations(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint guest_token_hash_not_empty check (length(token_hash) >= 32)
);

create index if not exists guest_invitation_tokens_expiry_idx
  on public.guest_invitation_tokens (expires_at);

alter table public.guest_invitation_tokens enable row level security;
revoke all on public.guest_invitation_tokens from anon, authenticated;

create table if not exists public.guest_access_grants (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.guest_invitations(id) on delete cascade,
  guest_user_id uuid not null references auth.users(id) on delete cascade,
  access_level text not null check (access_level in ('explorer','visitor','collaborator','special_guest')),
  allowed_departments text[] not null default '{}',
  status text not null default 'active' check (status in ('active','revoked','expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint guest_grant_future_expiry check (expires_at > created_at)
);

create index if not exists guest_access_grants_user_status_idx
  on public.guest_access_grants (guest_user_id, status, expires_at);

alter table public.guest_access_grants enable row level security;
revoke all on public.guest_access_grants from anon;
revoke insert, update, delete on public.guest_access_grants from authenticated;
grant select on public.guest_access_grants to authenticated;

drop policy if exists "Guests and owner can read guest grants" on public.guest_access_grants;
create policy "Guests and owner can read guest grants"
  on public.guest_access_grants
  for select
  to authenticated
  using (
    guest_user_id = auth.uid()
    or exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  );

create table if not exists public.guest_invitation_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.guest_invitations(id) on delete cascade,
  event_type text not null check (event_type in (
    'draft_created','sent','delivery_failed','accepted','expired','revoked','access_used'
  )),
  actor_user_id uuid references auth.users(id) on delete set null,
  event_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists guest_invitation_events_invitation_idx
  on public.guest_invitation_events (invitation_id, created_at desc);

alter table public.guest_invitation_events enable row level security;
revoke all on public.guest_invitation_events from anon;
revoke insert, update, delete on public.guest_invitation_events from authenticated;
grant select on public.guest_invitation_events to authenticated;

drop policy if exists "Founder reads guest invitation events" on public.guest_invitation_events;
create policy "Founder reads guest invitation events"
  on public.guest_invitation_events
  for select
  to authenticated
  using (
    exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  );

create or replace function public.adeverse_guest_has_department_access(department_key text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.guest_access_grants g
    where g.guest_user_id = auth.uid()
      and g.status = 'active'
      and g.expires_at > now()
      and lower(trim(department_key)) = any (
        select lower(trim(x.department)) from unnest(g.allowed_departments) as x(department)
      )
  );
$$;

revoke all on function public.adeverse_guest_has_department_access(text) from public, anon;
grant execute on function public.adeverse_guest_has_department_access(text) to authenticated;

comment on table public.guest_invitation_tokens is
  'Private one-time invitation token hashes. Accessible only to trusted backend service role.';
comment on table public.guest_access_grants is
  'Guest identity and department grants. Client users cannot create or modify grants.';
comment on table public.guest_invitation_events is
  'Append-only invitation lifecycle audit events written by trusted backend service.';
comment on function public.adeverse_guest_has_department_access(text) is
  'RLS helper. A grant does not expose a department until that department table has an explicit policy using this function.';
