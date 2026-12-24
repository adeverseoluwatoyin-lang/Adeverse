-- ADEVERSE migration 031: independent A&S Creative Intelligence
-- Run after migration 030. This does not alter ADEVERSE AI tables or functions.
create table if not exists public.as_ai_conversations (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 assistant_key text not null check (assistant_key in (
  'creative_management','graphics_design','celebration','video_production',
  'creative_writing','client_delivery','client_crm','finance',
  'office_records','asset_library','business_reporting'
 )),
 title text not null default 'New A&S AI conversation',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.as_ai_messages (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null references public.as_ai_conversations(id) on delete cascade,
 role text not null check (role in ('user','assistant')),
 content text not null,
 created_at timestamptz not null default now()
);
alter table public.as_ai_conversations enable row level security;
alter table public.as_ai_messages enable row level security;
drop policy if exists "Owner manages A&S AI conversations" on public.as_ai_conversations;
create policy "Owner manages A&S AI conversations" on public.as_ai_conversations
 for all using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists "Owner manages A&S AI messages" on public.as_ai_messages;
create policy "Owner manages A&S AI messages" on public.as_ai_messages
 for all using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create index if not exists as_ai_conversations_owner_updated_idx
 on public.as_ai_conversations(owner_id,updated_at desc);
create index if not exists as_ai_messages_owner_conversation_created_idx
 on public.as_ai_messages(owner_id,conversation_id,created_at);
create or replace function public.as_ai_check_conversation_owner()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if not exists(select 1 from public.as_ai_conversations c where c.id=new.conversation_id and c.owner_id=new.owner_id) then
  raise exception 'A&S AI messages must belong to a conversation in the same owner workspace';
 end if;
 return new;
end; $$;
drop trigger if exists as_ai_messages_owner_check on public.as_ai_messages;
create trigger as_ai_messages_owner_check before insert or update of conversation_id,owner_id
 on public.as_ai_messages for each row execute function public.as_ai_check_conversation_owner();
drop trigger if exists as_ai_conversations_updated_at on public.as_ai_conversations;
create trigger as_ai_conversations_updated_at before update on public.as_ai_conversations
 for each row execute function public.as_hq_set_updated_at();
