-- ADEVERSE Academic Office: announcement planning records
-- Safe to run more than once. Existing academic records are preserved.

alter table public.academic_office_records
  drop constraint if exists academic_office_records_record_type_check;

alter table public.academic_office_records
  add constraint academic_office_records_record_type_check
  check (record_type in (
    'courses','tasks','team','journal','events','resources','reports',
    'presentations','attendance','assessments','tutors','tutorial_slots',
    'announcements'
  ));
