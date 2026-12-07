-- Secure student question access and permit resuming an unfinished exam.
begin;
drop policy if exists "questions read authenticated" on public.questions;
-- Admins retain access through the existing "admin manages questions" policy.
-- Students receive question text/options only from start-exam Edge Function.
revoke select on public.questions from authenticated;
grant select, insert, update, delete on public.questions to service_role;
notify pgrst, 'reload schema';
commit;
