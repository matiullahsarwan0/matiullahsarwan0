# SARWAN ONLINE EXAM CENTER

A multilingual (Pashto, Dari, English) online examination center.

## Features

- Admin-created student accounts with a manually assigned Student ID.
- Exam creation, scheduling, and student-by-student exam assignment.
- Server-side exam start, timer enforcement, grading, and one-attempt protection.
- Correct answers stored separately in `question_answers`; answer keys are not sent to student browsers.
- Admin results dashboard with separate Excel exports for each exam.

## GitHub Pages deployment

The repository name must be `matiullahsarwan0.github.io`. Publish from the `main` branch and the root folder. The `.nojekyll` file keeps GitHub Pages from treating this static HTML/JavaScript site as a Jekyll project.

After a push, check **Actions → pages build and deployment**. The site URL is:

https://matiullahsarwan0.github.io/

## Supabase configuration

- `config.js` contains only the project URL and browser-safe publishable key.
- Never put a Supabase service-role key or secret key in `config.js`, HTML, or browser JavaScript.
- The Edge Functions use the server-side `SERVICE_ROLE_KEY` secret. Keep it configured only in Supabase Function Secrets.
- Edge Functions are deployed separately from GitHub Pages.

The current production database is already configured. **Do not rerun `schema.sql` or old migration scripts blindly against the live database**; they are historical setup scripts and may not reflect the current production schema. Apply future database changes as reviewed migrations.

## Security model

Students can read only exams assigned to their account. Exam questions are delivered through the authenticated `start-exam` Edge Function. Submission and grading run through `submit-exam`; students cannot write their own scores or read the answer-key table. Admin-only operations validate the signed-in user and the role stored in `user_roles`.

The camera preview is optional and is not recorded or uploaded by this application.
