create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  student_code text,
  father_name text,
  created_at timestamptz default now()
);
create unique index if not exists profiles_student_code_normalized_unique
  on public.profiles (lower(btrim(student_code)))
  where student_code is not null and btrim(student_code) <> '';
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','student'))
);
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text,
  duration_minutes int not null default 30 check (duration_minutes between 1 and 300),
  created_by uuid not null references auth.users(id),
  created_at timestamptz default now(),
  scheduled_at timestamptz
);
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_text text not null,
  options jsonb not null,
  marks integer not null default 1 check (marks between 1 and 1000)
);
create table if not exists public.question_answers (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_index int not null check (correct_index between 0 and 3)
);
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  student_id uuid not null references auth.users(id),
  score int not null,
  total int not null,
  answers jsonb not null default '{}',
  created_at timestamptz default now()
);


create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  registration_no text not null unique,
  student_id uuid not null references auth.users(id) on delete restrict,
  exam_id uuid not null references public.exams(id) on delete restrict,
  attempt_id uuid not null unique references public.attempts(id) on delete restrict,
  student_name text not null,
  father_name text not null default '',
  course_name text not null,
  score integer not null,
  total integer not null check (total > 0),
  percentage numeric(5,2) not null check (percentage > 75 and percentage <= 100),
  issued_at timestamptz not null default now(),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.certificates enable row level security;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $ select exists(select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'); $;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function public.new_profile()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''));
  insert into public.user_roles(user_id,role) values(new.id,'student');
  return new;
end;
$$;
drop trigger if exists auth_user_created_profile on auth.users;
create trigger auth_user_created_profile after insert on auth.users for each row execute procedure public.new_profile();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.exams enable row level security;
alter table public.questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.attempts enable row level security;
alter table public.certificates enable row level security;

drop policy if exists "profile read own or admin" on public.profiles;
create policy "profile read own or admin" on public.profiles for select to authenticated using(id=(select auth.uid()) or (select private.is_admin()));
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
drop policy if exists "role read own or admin" on public.user_roles;
create policy "role read own or admin" on public.user_roles for select to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));
drop policy if exists "exams read authenticated" on public.exams;
create policy "exams read authenticated" on public.exams for select to authenticated using((select private.is_admin()));
drop policy if exists "admin manages exams" on public.exams;
create policy "admin manages exams" on public.exams for all to authenticated using((select private.is_admin())) with check((select private.is_admin()));
drop policy if exists "questions read authenticated" on public.questions;
-- Questions are delivered to students only by the authenticated start-exam Edge Function.
drop policy if exists "admin manages questions" on public.questions;
create policy "admin manages questions" on public.questions for all to authenticated using((select private.is_admin())) with check((select private.is_admin()));
drop policy if exists "admin manages question answers" on public.question_answers;
create policy "admin manages question answers" on public.question_answers for all to authenticated using((select private.is_admin())) with check((select private.is_admin()));
drop policy if exists "attempts read own or admin" on public.attempts;
create policy "attempts read own or admin" on public.attempts for select to authenticated using((select private.is_admin()));
drop policy if exists "student inserts own attempt" on public.attempts;

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update, delete on public.exams, public.questions, public.question_answers, public.certificates to authenticated;
grant select on public.attempts to authenticated;
revoke insert, update, delete on public.attempts from authenticated;
grant select, insert, update, delete on public.attempts, public.question_answers, public.certificates to service_role;

-- Set the first administrator manually after creating the intended Auth user:
-- insert into public.user_roles(user_id,role) values ('YOUR-USER-UUID','admin')
-- on conflict(user_id) do update set role='admin';
