-- ADEVERSE Guest Network: trusted service permissions + atomic one-time redemption.
-- Run after migrations 005 and 006. Does not grant guests access to any department table.

grant all privileges on table
  public.guest_invitations,
  public.guest_invitation_tokens,
  public.guest_access_grants,
  public.guest_invitation_events
to service_role;

revoke all on table public.guest_invitation_tokens from anon, authenticated;
revoke insert, update, delete on table public.guest_access_grants from anon, authenticated;
revoke insert, update, delete on table public.guest_invitation_events from anon, authenticated;

create or replace function public.redeem_adeverse_guest_invitation(
  p_token_hash text,
  p_guest_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_token public.guest_invitation_tokens%rowtype;
  v_invitation public.guest_invitations%rowtype;
  v_guest_email text;
begin
  if p_token_hash is null or length(p_token_hash) <> 64 or p_guest_user_id is null then
    return jsonb_build_object('success', false, 'error', 'Invalid invitation details.');
  end if;

  select lower(trim(u.email))
    into v_guest_email
  from auth.users u
  where u.id = p_guest_user_id
    and u.email_confirmed_at is not null;

  if v_guest_email is null then
    return jsonb_build_object('success', false, 'error', 'A verified guest email is required.');
  end if;

  select *
    into v_token
  from public.guest_invitation_tokens t
  where t.token_hash = p_token_hash
  for update;

  if not found or v_token.consumed_at is not null or v_token.expires_at <= now() then
    return jsonb_build_object('success', false, 'error', 'This invitation link is invalid, expired or already used.');
  end if;

  select *
    into v_invitation
  from public.guest_invitations i
  where i.id = v_token.invitation_id
  for update;

  if not found
     or v_invitation.status <> 'sent'
     or v_invitation.expires_at <= now()
     or lower(trim(v_invitation.invited_email)) <> v_guest_email
     or cardinality(v_invitation.allowed_departments) = 0 then
    return jsonb_build_object('success', false, 'error', 'This invitation cannot be accepted by this account.');
  end if;

  insert into public.guest_access_grants (
    invitation_id, guest_user_id, access_level, allowed_departments, status, expires_at
  ) values (
    v_invitation.id, p_guest_user_id, v_invitation.access_level,
    v_invitation.allowed_departments, 'active', v_invitation.expires_at
  );

  update public.guest_invitation_tokens
    set consumed_at = now()
  where invitation_id = v_invitation.id;

  update public.guest_invitations
    set status = 'accepted'
  where id = v_invitation.id;

  insert into public.guest_invitation_events (
    invitation_id, event_type, actor_user_id, event_details
  ) values (
    v_invitation.id, 'accepted', p_guest_user_id,
    jsonb_build_object('accepted_email', v_guest_email)
  );

  return jsonb_build_object('success', true, 'access_level', v_invitation.access_level);
end;
$$;

revoke all on function public.redeem_adeverse_guest_invitation(text, uuid) from public, anon, authenticated;
grant execute on function public.redeem_adeverse_guest_invitation(text, uuid) to service_role;

comment on function public.redeem_adeverse_guest_invitation(text, uuid) is
  'Atomic one-time invitation redemption. Requires a verified Auth email matching the invitation. Callable only by trusted service_role.';
