-- ADEVERSE Guest Network foundation
-- Owner-managed invitation records. Email delivery and guest acceptance are
-- deliberately handled by a future trusted Edge Function, never by client secrets.

create table if not exists public.guest_invitations (
  id uuid primary key default gen_random_uuid(),
  invited_email text not null,
  access_level text not null check (access_level in ('explorer','visitor','collaborator','special_guest')),
  allowed_departments text[] not null default '{}',
  expires_at timestamptz not null,
  status text not null default 'draft' check (status in ('draft','sent','accepted','expired','revoked')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guest_invitation_email_format check (position('@' in invited_email) > 1),
  constraint guest_invitation_future_expiry check (expires_at > created_at)
);

create index if not exists guest_invitations_owner_created_idx
  on public.guest_invitations (created_by, created_at desc);

create index if not exists guest_invitations_status_expiry_idx
  on public.guest_invitations (status, expires_at);

alter table public.guest_invitations enable row level security;

revoke all on public.guest_invitations from anon;
revoke insert, update, delete on public.guest_invitations from authenticated;
grant select, insert, update, delete on public.guest_invitations to authenticated;

drop policy if exists "Founder manages guest invitations" on public.guest_invitations;
create policy "Founder manages guest invitations"
  on public.guest_invitations
  for all
  to authenticated
  using (
    created_by = auth.uid()
    and exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  )
  with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  );

create or replace function public.set_guest_invitation_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists guest_invitations_updated_at on public.guest_invitations;
create trigger guest_invitations_updated_at
before update on public.guest_invitations
for each row execute function public.set_guest_invitation_updated_at();

-- NOTE: These records are invitation drafts only. Do not mark invitations as
-- sent until a trusted Edge Function generates a one-time token, stores only
-- its hash, and delivers the link. Guest sessions must remain blocked from the
-- private app until department-scoped guest RLS and UI access checks are live.
