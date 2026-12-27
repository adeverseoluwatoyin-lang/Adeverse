-- ADEVERSE Guest Network: owner-controlled revocation and expiry maintenance.
-- Access is denied immediately at expires_at by adeverse_guest_has_department_access().
-- This migration also normalises stored statuses and adds an audited revoke action.

create or replace function public.expire_adeverse_guest_access()
returns integer
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_expired_count integer := 0;
begin
  if not (
    auth.role() = 'service_role'
    or exists (
      select 1 from public.app_access a
      where a.user_id = auth.uid() and a.role = 'owner'
    )
  ) then
    raise exception 'Founder permission required';
  end if;

  with expired_grants as (
    update public.guest_access_grants g
       set status = 'expired'
     where g.status = 'active'
       and g.expires_at <= now()
    returning g.invitation_id
  ),
  grant_events as (
    insert into public.guest_invitation_events (
      invitation_id, event_type, actor_user_id, event_details
    )
    select eg.invitation_id, 'expired', auth.uid(),
           jsonb_build_object('source', 'expiry_maintenance', 'scope', 'guest_access')
      from expired_grants eg
    returning id
  )
  select count(*) into v_expired_count from grant_events;

  with expired_invitations as (
    update public.guest_invitations i
       set status = 'expired'
     where i.status in ('draft', 'sent', 'accepted')
       and i.expires_at <= now()
    returning i.id
  )
  insert into public.guest_invitation_events (
    invitation_id, event_type, actor_user_id, event_details
  )
  select ei.id, 'expired', auth.uid(),
         jsonb_build_object('source', 'expiry_maintenance', 'scope', 'invitation')
    from expired_invitations ei
  on conflict do nothing;

  return v_expired_count;
end;
$$;

revoke all on function public.expire_adeverse_guest_access() from public, anon;
grant execute on function public.expire_adeverse_guest_access() to authenticated, service_role;

create or replace function public.revoke_adeverse_guest_invitation(
  p_invitation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_invitation public.guest_invitations%rowtype;
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not exists (
    select 1 from public.app_access a
    where a.user_id = v_actor and a.role = 'owner'
  ) then
    return jsonb_build_object('success', false, 'error', 'Founder permission required.');
  end if;

  select * into v_invitation
    from public.guest_invitations
   where id = p_invitation_id
     and created_by = v_actor
   for update;

  if not found then
    return jsonb_build_object('success', false, 'error', 'Invitation not found.');
  end if;

  if v_invitation.status = 'revoked' then
    return jsonb_build_object('success', true, 'message', 'Invitation is already revoked.');
  end if;

  if v_invitation.status = 'expired' or v_invitation.expires_at <= now() then
    update public.guest_invitations
       set status = 'expired'
     where id = v_invitation.id;

    update public.guest_access_grants
       set status = 'expired'
     where invitation_id = v_invitation.id
       and status = 'active';

    update public.guest_invitation_tokens
       set consumed_at = coalesce(consumed_at, now())
     where invitation_id = v_invitation.id;

    return jsonb_build_object('success', true, 'message', 'Invitation has expired; access is already blocked.');
  end if;

  update public.guest_invitations
     set status = 'revoked'
   where id = v_invitation.id;

  update public.guest_access_grants
     set status = 'revoked',
         revoked_at = coalesce(revoked_at, now())
   where invitation_id = v_invitation.id
     and status = 'active';

  update public.guest_invitation_tokens
     set consumed_at = coalesce(consumed_at, now())
   where invitation_id = v_invitation.id;

  insert into public.guest_invitation_events (
    invitation_id, event_type, actor_user_id, event_details
  ) values (
    v_invitation.id, 'revoked', v_actor,
    jsonb_build_object('source', 'founder_guest_network_control')
  );

  return jsonb_build_object('success', true, 'message', 'Invitation and any active guest access have been revoked.');
end;
$$;

revoke all on function public.revoke_adeverse_guest_invitation(uuid) from public, anon;
grant execute on function public.revoke_adeverse_guest_invitation(uuid) to authenticated;

comment on function public.expire_adeverse_guest_access() is
  'Marks elapsed invitations and guest grants expired. Department access is independently denied by the expiry timestamp.';
comment on function public.revoke_adeverse_guest_invitation(uuid) is
  'Founder-only immediate revocation of an invitation, unused token and any active guest grant, with audit event.';
