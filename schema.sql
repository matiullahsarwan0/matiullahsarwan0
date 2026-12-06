create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,full_name text not null default '',created_at timestamptz default now());
create table if not exists public.user_roles(user_id uuid primary key references auth.users(id) on delete cascade,role text not null check(role in ('admin','student')));
create table if not exists public.exams(id uuid primary key default gen_random_uuid(),title text not null,subject text,duration_minutes int not null default 30 check(duration_minutes between 1 and 300),created_by uuid not null references auth.users(id),created_at timestamptz default now());
create table if not exists public.questions(id uuid primary key default gen_random_uuid(),exam_id uuid not null references public.exams(id) on delete cascade,question_text text not null,options jsonb not null,correct_index int not null check(correct_index between 0 and 3));
create table if not exists public.attempts(id uuid primary key default gen_random_uuid(),exam_id uuid not null references public.exams(id),student_id uuid not null references auth.users(id),score int not null,total int not null,answers jsonb not null default '{}',created_at timestamptz default now());
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin'); $$;
create or replace function public.new_profile() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); insert into public.user_roles(user_id,role) values(new.id,'student'); return new; end; $$;
drop trigger if exists auth_user_created_profile on auth.users;
create trigger auth_user_created_profile after insert on auth.users for each row execute procedure public.new_profile();
alter table public.profiles enable row level security; alter table public.user_roles enable row level security; alter table public.exams enable row level security; alter table public.questions enable row level security; alter table public.attempts enable row level security;
create policy "profile read own or admin" on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy "profile update own" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "role read own or admin" on public.user_roles for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "exams read authenticated" on public.exams for select to authenticated using(true);
create policy "admin manages exams" on public.exams for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "questions read authenticated" on public.questions for select to authenticated using(true);
create policy "admin manages questions" on public.questions for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "attempts read own or admin" on public.attempts for select to authenticated using(student_id=auth.uid() or public.is_admin());
create policy "student inserts own attempt" on public.attempts for insert to authenticated with check(student_id=auth.uid());
-- ADMIN: after registering your intended admin account, get its UUID from Authentication > Users
-- then run: insert into public.user_roles(user_id,role) values ('YOUR-USER-UUID','admin') on conflict(user_id) do update set role='admin';
-- user_roles has no client insert/update/delete policy: users cannot self-promote.
-- For a high-stakes exam, move answer grading to a trusted server/Edge Function; correct_index is currently readable to authenticated users.