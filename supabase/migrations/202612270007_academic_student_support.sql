-- ADEVERSE Academic Director's Office: NSLB and Freshers support records
-- Safe, non-destructive constraint extension. Existing academic records are preserved.
-- Apply this migration in the ADEVERSE Supabase SQL Editor before relying on cloud sync
-- for the Student Support & NSLB section.

alter table public.academic_office_records
  drop constraint if exists academic_office_records_record_type_check;

alter table public.academic_office_records
  add constraint academic_office_records_record_type_check
  check (record_type in (
    'courses','tasks','team','journal','events','resources','reports',
    'presentations','attendance','assessments','tutors','tutorial_slots',
    'announcements','support'
  ));
