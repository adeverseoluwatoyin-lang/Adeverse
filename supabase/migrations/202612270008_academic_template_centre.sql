-- ADEVERSE Academic Director's Office: Academic Template Centre cloud record type
-- Safe constraint extension. Existing academic records and RLS policies are preserved.
-- Apply this migration in the ADEVERSE Supabase SQL Editor to enable cloud sync
-- for the Academic Calendar, Registers, Plans, Presentations, Students Directory,
-- Winners/Special Persons/Volunteers Directory and Certificate Centre.

alter table public.academic_office_records
  drop constraint if exists academic_office_records_record_type_check;

alter table public.academic_office_records
  add constraint academic_office_records_record_type_check
  check (record_type in (
    'courses','tasks','team','journal','events','resources','reports',
    'presentations','attendance','assessments','tutors','tutorial_slots',
    'announcements','support','template_centre'
  ));
