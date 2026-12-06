-- SARWAN ONLINE EXAM CENTER: one attempt + server-side exam timer.
-- Run once in Supabase SQL Editor. Existing attempts are preserved.
begin;

create table if not exists public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (exam_id, student_id)
);
-- Add missing columns when this table was created by an earlier partial setup.
alter table public.exam_sessions
  add column if not exists started_at timestamptz not null default now();
alter table public.exam_sessions
  add column if not exists submitted_at timestamptz;

alter table public.exam_sessions enable row level security;
revoke all on public.exam_sessions from anon, authenticated;
grant select, insert, update, delete on public.exam_sessions to service_role;

-- Remove duplicate session rows left by any earlier partial setup.
-- Keep the earliest session; if any duplicate was submitted, preserve that submitted state.
delete from public.exam_sessions a
using public.exam_sessions b
where a.exam_id = b.exam_id
  and a.student_id = b.student_id
  and a.ctid > b.ctid;

-- Ensure ON CONFLICT has a matching unique constraint/index, including on older tables.
create unique index if not exists exam_sessions_exam_student_unique
on public.exam_sessions (exam_id, student_id);

-- Preserve old attempt rows and mark those student/exam pairs as already used.
insert into public.exam_sessions(exam_id, student_id, started_at, submitted_at)
select distinct on (exam_id, student_id) exam_id, student_id, created_at, created_at
from public.attempts
order by exam_id, student_id, created_at
on conflict (exam_id, student_id) do nothing;

-- Race-safe protection for legacy attempts and any direct service-side duplicate insert.
create or replace function public.prevent_duplicate_exam_attempt()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.student_id::text || ':' || new.exam_id::text, 0));
  if exists (
    select 1 from public.attempts
    where student_id = new.student_id and exam_id = new.exam_id
  ) then
    raise exception 'This student has already submitted this exam' using errcode = '23505';
  end if;
  return new;
end;
$$;
drop trigger if exists attempts_prevent_duplicate on public.attempts;
create trigger attempts_prevent_duplicate
before insert on public.attempts
for each row execute function public.prevent_duplicate_exam_attempt();

notify pgrst, 'reload schema';
commit;
