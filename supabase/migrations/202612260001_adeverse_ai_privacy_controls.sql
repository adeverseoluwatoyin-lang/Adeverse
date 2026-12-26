-- ADEVERSE AI privacy controls. Existing history is preserved; new long-term memory is OFF until explicitly enabled.
create table if not exists public.adeverse_ai_privacy_settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  memory_enabled boolean not null default false,
  companion_memory_enabled boolean not null default false,
  conversation_history_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.adeverse_ai_privacy_settings enable row level security;
drop policy if exists "Owner manages own AI privacy settings" on public.adeverse_ai_privacy_settings;
create policy "Owner manages own AI privacy settings"
on public.adeverse_ai_privacy_settings for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists adeverse_ai_privacy_settings_owner_idx
on public.adeverse_ai_privacy_settings(owner_id);
