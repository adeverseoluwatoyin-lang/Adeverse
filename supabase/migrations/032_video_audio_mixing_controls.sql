-- ADEVERSE Video Studio: persisted audio mixing controls.
-- Safe to run once; adds defaults without changing existing clip timing.
alter table public.video_timeline_items
  add column if not exists volume numeric(5,3) not null default 1,
  add column if not exists fade_in_seconds numeric(8,3) not null default 0,
  add column if not exists fade_out_seconds numeric(8,3) not null default 0,
  add column if not exists playback_rate numeric(5,3) not null default 1,
  add column if not exists audio_effects jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'video_timeline_items_volume_range') then
    alter table public.video_timeline_items add constraint video_timeline_items_volume_range check (volume >= 0 and volume <= 2);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'video_timeline_items_fade_nonnegative') then
    alter table public.video_timeline_items add constraint video_timeline_items_fade_nonnegative check (fade_in_seconds >= 0 and fade_out_seconds >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'video_timeline_items_playback_rate_range') then
    alter table public.video_timeline_items add constraint video_timeline_items_playback_rate_range check (playback_rate >= 0.25 and playback_rate <= 4);
  end if;
end $$;
