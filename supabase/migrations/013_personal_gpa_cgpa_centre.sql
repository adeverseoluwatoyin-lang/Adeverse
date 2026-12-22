-- ADEVERSE: private founder-only GPA & CGPA Centre
-- Run once in the Supabase SQL Editor after signing in as the project owner.

create table if not exists public.gpa_semesters (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  academic_year text not null,
  term text not null default 'First Semester',
  courses jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gpa_semesters_owner_created_idx
  on public.gpa_semesters(owner_id, created_at);

create table if not exists public.gpa_settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  grading_scale jsonb not null default '[
    {"grade":"A","min":70,"points":5},
    {"grade":"B","min":60,"points":4},
    {"grade":"C","min":50,"points":3},
    {"grade":"D","min":45,"points":2},
    {"grade":"E","min":40,"points":1},
    {"grade":"F","min":0,"points":0}
  ]'::jsonb,
  target_cgpa numeric(4,2) not null default 4.50 check (target_cgpa >= 0 and target_cgpa <= 5),
  updated_at timestamptz not null default now()
);

alter table public.gpa_semesters enable row level security;
alter table public.gpa_settings enable row level security;

drop policy if exists "Owner manages own GPA semesters" on public.gpa_semesters;
create policy "Owner manages own GPA semesters"
  on public.gpa_semesters for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "Owner manages own GPA settings" on public.gpa_settings;
create policy "Owner manages own GPA settings"
  on public.gpa_settings for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create or replace function public.set_gpa_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists gpa_semesters_updated_at on public.gpa_semesters;
create trigger gpa_semesters_updated_at
before update on public.gpa_semesters
for each row execute function public.set_gpa_updated_at();

drop trigger if exists gpa_settings_updated_at on public.gpa_settings;
create trigger gpa_settings_updated_at
before update on public.gpa_settings
for each row execute function public.set_gpa_updated_at();

grant select, insert, update, delete on public.gpa_semesters to authenticated;
grant select, insert, update, delete on public.gpa_settings to authenticated;
