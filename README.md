# SARWAN ONLINE EXAM CENTER

A multilingual (Pashto, Dari, English) online examination center starter.

## Setup
1. Run `schema.sql` in the Supabase SQL Editor.
2. Create/verify the intended admin account in Supabase Authentication.
3. Copy that account's UUID from Authentication > Users and run the one-time admin bootstrap SQL comment at the bottom of `schema.sql`.
4. Verify `config.js` contains the project URL and public publishable key. Never put a service-role/secret key in browser code.
5. Enable GitHub Pages from Settings > Pages, selecting Deploy from a branch, `main`, `/ (root)`.

The role table has no client write policy, so public registrations receive the student role and cannot promote themselves. For high-stakes exams, move answer grading to a trusted Edge Function before launch; this starter exposes the answer key to authenticated users. Camera preview is optional and not recorded or uploaded.