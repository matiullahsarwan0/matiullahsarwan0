-- SARWAN ONLINE EXAM CENTER: secure grading migration
-- Run once in Supabase SQL Editor. This preserves existing exams, questions, users and attempts.
begin;

create table if not exists public.question_answers (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_index int not null check (correct_index between 0 and 3)
);

alter table public.question_answers enable row level security;

drop policy if exists "admin manages question answers" on public.question_answers;
create policy "admin manages question answers"
on public.question_answers for all to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

grant select, insert, update, delete on public.question_answers to authenticated;

-- Copy existing answer keys before removing the exposed column.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='questions' and column_name='correct_index'
  ) then
    execute 'insert into public.question_answers(question_id, correct_index)
             select id, correct_index from public.questions
             on conflict (question_id) do update set correct_index=excluded.correct_index';
    execute 'alter table public.questions drop column correct_index';
  end if;
end $$;

-- Students must submit exams through the trusted Edge Function, not write their own scores.
drop policy if exists "student inserts own attempt" on public.attempts;
revoke insert, update, delete on public.attempts from authenticated;

-- Ensure the service role can write attempts and read the private answer table.
grant select, insert, update, delete on public.attempts to service_role;
grant select, insert, update, delete on public.question_answers to service_role;

notify pgrst, 'reload schema';
commit;
