-- ADEVERSE AI foundation: private, owner-scoped conversations, messages and explicit memories.
create table if not exists public.adeverse_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  assistant_key text not null default 'personal',
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (assistant_key in ('personal','secretary','academic','islamic','science','software','tiling','creative','video','photo','learning','development'))
);
alter table public.adeverse_ai_conversations drop constraint if exists adeverse_ai_conversations_assistant_key_check;
alter table public.adeverse_ai_conversations add constraint adeverse_ai_conversations_assistant_key_check check (assistant_key in ('personal','secretary','academic','islamic','science','software','tiling','creative','video','photo','learning','development','virtual_friend','virtual_girlfriend'));
create table if not exists public.adeverse_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.adeverse_ai_conversations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 24000),
  created_at timestamptz not null default now()
);
create table if not exists public.adeverse_ai_memories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  memory text not null check (char_length(memory) between 1 and 4000),
  category text not null default 'personal',
  source_conversation_id uuid references public.adeverse_ai_conversations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.adeverse_ai_conversations enable row level security;
alter table public.adeverse_ai_messages enable row level security;
alter table public.adeverse_ai_memories enable row level security;
drop policy if exists "Owner manages own AI conversations" on public.adeverse_ai_conversations;
create policy "Owner manages own AI conversations" on public.adeverse_ai_conversations
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owner manages own AI messages" on public.adeverse_ai_messages;
create policy "Owner manages own AI messages" on public.adeverse_ai_messages
for all to authenticated
using (
  owner_id = auth.uid()
  and exists (
    select 1 from public.adeverse_ai_conversations c
    where c.id = conversation_id and c.owner_id = auth.uid()
  )
)
with check (
  owner_id = auth.uid()
  and exists (
    select 1 from public.adeverse_ai_conversations c
    where c.id = conversation_id and c.owner_id = auth.uid()
  )
);
drop policy if exists "Owner manages own AI memories" on public.adeverse_ai_memories;
create policy "Owner manages own AI memories" on public.adeverse_ai_memories
for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists adeverse_ai_conversations_owner_updated_idx on public.adeverse_ai_conversations(owner_id, updated_at desc);
create index if not exists adeverse_ai_messages_conversation_created_idx on public.adeverse_ai_messages(conversation_id, created_at);
create index if not exists adeverse_ai_memories_owner_created_idx on public.adeverse_ai_memories(owner_id, created_at desc);
create or replace function public.set_adeverse_ai_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists adeverse_ai_conversations_updated_at on public.adeverse_ai_conversations;
create trigger adeverse_ai_conversations_updated_at before update on public.adeverse_ai_conversations
for each row execute function public.set_adeverse_ai_updated_at();
drop trigger if exists adeverse_ai_memories_updated_at on public.adeverse_ai_memories;
create trigger adeverse_ai_memories_updated_at before update on public.adeverse_ai_memories
for each row execute function public.set_adeverse_ai_updated_at();

-- Persistent AI companion identities and evolving relationships for the Virtual Universe.
create table if not exists public.adeverse_ai_companions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  companion_key text not null,
  display_name text not null,
  companion_type text not null check (companion_type in ('friend','girlfriend')),
  persona jsonb not null default '{}'::jsonb,
  appearance jsonb not null default '{}'::jsonb,
  emotional_state jsonb not null default '{"mood":"calm","energy":70,"trust":0,"affection":0,"stress":0}'::jsonb,
  relationship_stage text not null default 'new_acquaintance',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, companion_key)
);
create table if not exists public.adeverse_ai_companion_memories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  companion_id uuid not null references public.adeverse_ai_companions(id) on delete cascade,
  memory text not null check (char_length(memory) between 1 and 3000),
  memory_type text not null default 'shared_experience',
  importance smallint not null default 3 check (importance between 1 and 5),
  created_at timestamptz not null default now()
);
create table if not exists public.adeverse_ai_companion_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  companion_id uuid not null references public.adeverse_ai_companions(id) on delete cascade,
  event_type text not null,
  event_data jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);
alter table public.adeverse_ai_companions enable row level security;
alter table public.adeverse_ai_companion_memories enable row level security;
alter table public.adeverse_ai_companion_events enable row level security;
drop policy if exists "Owner manages own AI companions" on public.adeverse_ai_companions;
create policy "Owner manages own AI companions" on public.adeverse_ai_companions for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "Owner manages own companion memories" on public.adeverse_ai_companion_memories;
create policy "Owner manages own companion memories" on public.adeverse_ai_companion_memories for all to authenticated using (owner_id = auth.uid() and exists (select 1 from public.adeverse_ai_companions c where c.id = companion_id and c.owner_id = auth.uid())) with check (owner_id = auth.uid() and exists (select 1 from public.adeverse_ai_companions c where c.id = companion_id and c.owner_id = auth.uid()));
drop policy if exists "Owner manages own companion events" on public.adeverse_ai_companion_events;
create policy "Owner manages own companion events" on public.adeverse_ai_companion_events for all to authenticated using (owner_id = auth.uid() and exists (select 1 from public.adeverse_ai_companions c where c.id = companion_id and c.owner_id = auth.uid())) with check (owner_id = auth.uid() and exists (select 1 from public.adeverse_ai_companions c where c.id = companion_id and c.owner_id = auth.uid()));
create index if not exists adeverse_ai_companions_owner_idx on public.adeverse_ai_companions(owner_id, updated_at desc);
create index if not exists adeverse_ai_companion_memories_lookup_idx on public.adeverse_ai_companion_memories(owner_id, companion_id, importance desc, created_at desc);
create index if not exists adeverse_ai_companion_events_lookup_idx on public.adeverse_ai_companion_events(owner_id, companion_id, occurred_at desc);
drop trigger if exists adeverse_ai_companions_updated_at on public.adeverse_ai_companions;
create trigger adeverse_ai_companions_updated_at before update on public.adeverse_ai_companions for each row execute function public.set_adeverse_ai_updated_at();
