# PrathamBridge Supabase Setup & Admin Provisioning Guide

## 0. Local SQLite Testing Mode (Before Connecting Hosted Supabase)
For local testing without Docker or a hosted Supabase URL, run the built-in Node SQLite server:
```bash
npm run db:local
```
- Stores data persistently in `supabase/.local.sqlite` and uploaded images in `supabase/.local-storage/course-images/` (both gitignored).
- Seeds the 22 published courses and modules automatically from `202612020005_seed_courses.sql` and mirrors RLS, Auth JWTs, Storage, and `submit-enquiry`.
- Configure `.env.local` (already gitignored) with `VITE_SUPABASE_URL=http://127.0.0.1:54321` and `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_local_prathambridge_dev`.
- When you are ready to connect your real hosted Supabase project, replace `.env.local` (or `.env`) with your hosted Supabase credentials and stop `db:local`.

## 1. Environment Configuration
1. Fill in `.env` (already gitignored; Vite loads `.env.local` first if uncommented, so keep local `db:local` lines commented in `.env.local` when using hosted Supabase):
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   VITE_SITE_URL=https://yourdomain.com
   ```
2. Ensure **public user sign-up is disabled** in your Supabase Dashboard:
   - **Authentication → Sign In / Providers → Email** (or **Auth Settings**): turn **OFF** *"Allow new users to sign up"*.
   - For local Supabase CLI (`supabase/config.toml`), `enable_signup = false` is already configured.

## 2. Database Migrations
Run all SQL files in `supabase/migrations/` in chronological order via Supabase CLI (`supabase link --project-ref YOUR_PROJECT_REF && supabase db push`) or the Supabase Dashboard **SQL Editor**:
1. `202612020001_schemas_extensions_and_admins.sql` — `private` schema, `pgcrypto`, `admin_profiles`, `public.is_admin()`
2. `202612020002_courses_and_modules.sql` — `courses`, `course_modules`, indexes, triggers, grants, RLS policies
3. `202612020003_enquiries_and_submit_rpc.sql` — `enquiries`, `private.enquiry_rate_limits`, `public.submit_enquiry(...)` RPC, RLS policies
4. `202612020004_storage_course_images.sql` — `course-images` Storage bucket + admin-only write policies
5. `202612020005_seed_courses.sql` — Idempotent seed of the 22 initial published courses and modules
6. `202612030006_events_gallery_results_storage.sql` — `events`, `event_gallery`, `event_results`, `event_outcomes`, and `event-images` Storage bucket
7. `202612030007_event_draft_support.sql` — Event draft ownership tracking and draft-vs-published constraints
8. `202612040008_add_aiml_course.sql` — Idempotent seed of the `AI & Machine Learning` course and 4 modules
9. `202612050009_placements_and_storage.sql` — `placements` table, strict RLS policies, and `placement-images` Storage bucket (zero seed rows)
10. `202612060010_enquiry_notifications.sql` — Email notification delivery tracking columns (`pending` / `sent` / `failed`) on `enquiries`

## 3. Provisioning an Authorised Administrator
Admin accounts must never be registered from public pages and never rely on client-editable `user_metadata`.
1. In **Supabase Dashboard → Authentication → Users**, invite or create the admin user with their official email and password.
2. Run this SQL in **Supabase Dashboard → SQL Editor** (replacing the email placeholder):
   ```sql
   INSERT INTO public.admin_profiles (id, role, is_active)
   SELECT id, 'super_admin', true
   FROM auth.users
   WHERE lower(email) = lower('admin@your-domain.com')
   ON CONFLICT (id) DO UPDATE
   SET is_active = true;
   ```
3. To revoke administrator access immediately at any time:
   ```sql
   UPDATE public.admin_profiles
   SET is_active = false
   WHERE id = '<USER_UUID>';
   ```

## 4. Edge Functions & Enquiry Email Notifications (`notify-enquiry` / `submit-enquiry`)
New enquiries are saved in `public.enquiries` and trigger an `AFTER INSERT` Supabase Database Webhook to `supabase/functions/notify-enquiry/index.ts`, which sends an HTML email via Resend.

Deploy the functions:
```bash
supabase functions deploy notify-enquiry --no-verify-jwt
supabase functions deploy submit-enquiry --no-verify-jwt
```

Required Edge Function secrets (never placed in `VITE_*` variables):
- `RESEND_API_KEY` — Your existing Resend API key
- `ADMIN_NOTIFICATION_EMAIL` — Destination inbox (e.g., `pb@support.prathmbridge.in`)
- `RESEND_FROM_EMAIL` — Verified sender (e.g., `PrathamBridge <team@updates.support.prathmbridge.in>`)
- `ENQUIRY_WEBHOOK_SECRET` — Shared secret sent by the Database Webhook in header `x-webhook-secret`
- `PUBLIC_SITE_URL` *(optional)* — Public domain used for the Admin Enquiries link inside notification emails
