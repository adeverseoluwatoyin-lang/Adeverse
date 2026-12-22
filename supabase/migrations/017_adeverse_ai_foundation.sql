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
