-- SARWAN ONLINE EXAM CENTER: allow only one attempt per student per exam.
-- Run once in Supabase SQL Editor. Existing attempts are preserved.
begin;

do $$
begin
  if exists (
    select 1
    from public.attempts
    group by student_id, exam_id
    having count(*) > 1
  ) then
    raise exception 'There are existing duplicate attempts. No data was changed. Review duplicate rows in public.attempts before running this migration again.';
  end if;
end $$;

create unique index if not exists attempts_one_per_student_exam
on public.attempts (student_id, exam_id);

notify pgrst, 'reload schema';
commit;
