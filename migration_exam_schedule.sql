-- SARWAN ONLINE EXAM CENTER: exam scheduling
alter table public.exams
  add column if not exists scheduled_at timestamptz;

create index if not exists exams_scheduled_at_idx
  on public.exams (scheduled_at);
