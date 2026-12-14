-- ============================================================================
-- School Management Portal (~100 Students, 4 Sections) - Supabase Schema
-- Run this file inside the Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Students
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  roll_no integer not null unique,
  full_name text not null,
  class_section text not null check (class_section in ('9-A', '9-B', '10-A', '10-B')),
  parent_phone text not null,
  email text not null unique
);

-- 2. Marks (Batch editable per class + subject + exam)
create table if not exists public.marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  subject text not null check (subject in ('Math', 'Science', 'English', 'Social Studies', 'Computer')),
  exam_type text not null check (exam_type in ('Unit Test 1', 'Midterm', 'Finals')),
  marks_obtained numeric(5,2) not null check (marks_obtained >= 0),
  max_marks numeric(5,2) not null default 100 check (max_marks > 0),
  updated_at timestamptz not null default now(),
  constraint marks_student_subject_exam_unique unique (student_id, subject, exam_type)
);

-- 3. Attendance (Daily 1-click toggle per student)
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null,
  status text not null check (status in ('Present', 'Absent', 'Late')),
  constraint attendance_student_date_unique unique (student_id, date)
);

-- 4. Meetings & PTM Scheduler
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  time text not null,
  audience text not null check (audience in ('All', 'Class 9-A', 'Class 9-B', 'Class 10-A', 'Class 10-B', 'Teachers')),
  meet_link text not null default ''
);

-- 5. Holidays, School Notices & Homework
create table if not exists public.holidays_notices (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('holiday', 'notice', 'homework')),
  title text not null,
  target_class text not null check (target_class in ('All', '9-A', '9-B', '10-A', '10-B')),
  event_date date not null,
  end_date date,
  details text not null default ''
);

-- Helpful indexes for fast class/date queries
create index if not exists idx_students_class on public.students(class_section, roll_no);
create index if not exists idx_marks_lookup on public.marks(exam_type, subject, student_id);
create index if not exists idx_attendance_date on public.attendance(date, student_id);

-- ============================================================================
-- Row Level Security (RLS)
-- Note: In Supabase Auth, store user_metadata.role = 'teacher' or 'student'
-- ============================================================================
alter table public.students enable row level security;
alter table public.marks enable row level security;
alter table public.attendance enable row level security;
alter table public.meetings enable row level security;
alter table public.holidays_notices enable row level security;

create policy "Authenticated read students" on public.students
  for select to authenticated using (true);

create policy "Authenticated read marks" on public.marks
  for select to authenticated using (true);

create policy "Authenticated read attendance" on public.attendance
  for select to authenticated using (true);

create policy "Authenticated read meetings" on public.meetings
  for select to authenticated using (true);

create policy "Authenticated read notices" on public.holidays_notices
  for select to authenticated using (true);

create policy "Teachers manage students" on public.students
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');

create policy "Teachers manage marks" on public.marks
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');

create policy "Teachers manage attendance" on public.attendance
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');

create policy "Teachers manage meetings" on public.meetings
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');

create policy "Teachers manage holidays_notices" on public.holidays_notices
  for all to authenticated
  using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher')
  with check ((auth.jwt() -> 'user_metadata' ->> 'role') = 'teacher');
