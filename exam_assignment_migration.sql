-- Exam assignment controls, student privacy, and admin profile editing.
begin;
create table if not exists public.exam_assignments (
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (exam_id, student_id)
);
alter table public.exam_assignments enable row level security;
drop policy if exists "students read own exam assignments" on public.exam_assignments;
create policy "students read own exam assignments" on public.exam_assignments
  for select to authenticated using (student_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "admins manage exam assignments" on public.exam_assignments;
create policy "admins manage exam assignments" on public.exam_assignments
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
grant select, insert, update, delete on public.exam_assignments to authenticated;
grant select, insert, update, delete on public.exam_assignments to service_role;

-- Preserve access to exams already created: assign existing exams to current students.
insert into public.exam_assignments(exam_id, student_id)
select e.id, r.user_id
from public.exams e cross join public.user_roles r
where r.role = 'student'
on conflict do nothing;

drop policy if exists "exams read authenticated" on public.exams;
drop policy if exists "students read assigned exams" on public.exams;
create policy "students read assigned exams" on public.exams
  for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.exam_assignments a
      where a.exam_id = exams.id and a.student_id = (select auth.uid())
    )
  );

-- Students must not be able to read their own marks; only admins can view attempts.
drop policy if exists "attempts read own or admin" on public.attempts;
drop policy if exists "admin reads attempts only" on public.attempts;
create policy "admin reads attempts only" on public.attempts
  for select to authenticated using ((select private.is_admin()));

drop policy if exists "admin update all profiles" on public.profiles;
create policy "admin update all profiles" on public.profiles
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

notify pgrst, 'reload schema';
commit;
