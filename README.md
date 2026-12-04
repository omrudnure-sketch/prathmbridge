# PrathamBridge Website & Admin Portal

Modern educational technology startup website and Supabase-backed Course Management & Admin Portal built with React, Vite, Tailwind CSS v4, Framer Motion, React Router, Lucide React, and `@supabase/supabase-js`.

## Quick Start

```bash
npm install
npm run dev
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_SITE_URL=https://www.yourdomain.com
```

> **Security Note:** Variables prefixed with `VITE_` are bundled into public client JavaScript. **Never** place `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or email API keys in `VITE_*` variables.
>
> **Canonical, SSR & Sitemap Behavior:** When `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SITE_URL` are configured at build time, `npm run build` automatically fetches published courses from Supabase, prerenders static HTML routes including `/courses/<slug>`, generates `dist/sitemap.xml`, and emits an absolute `Sitemap:` entry in `dist/robots.txt` while blocking `/admin` from crawlers.

## Supabase Setup & Admin Provisioning

1. Apply all SQL migrations in [supabase/migrations/](./supabase/migrations/) in order via Supabase SQL Editor or CLI (`supabase db push`):
   - `202612020001_schemas_extensions_and_admins.sql`
   - `202612020002_courses_and_modules.sql`
   - `202612020003_enquiries_and_submit_rpc.sql`
   - `202612020004_storage_course_images.sql`
   - `202612020005_seed_courses.sql`
2. Disable public Auth sign-ups in Supabase Dashboard (**Authentication → Sign In / Providers → Email**).
3. Create an admin user in Supabase Auth and register their UUID in `public.admin_profiles` using the instructions in [supabase/README.md](./supabase/README.md).
4. Optionally deploy the Edge Function in [supabase/functions/submit-enquiry/index.ts](./supabase/functions/submit-enquiry/index.ts) for real-IP extraction and Resend email notifications.

## Verification & Production Build

```bash
npm run lint
npm test
npm run build
```

## Hosting & Deployment Notes

- Deployment templates are included in [vercel.json](./vercel.json) and [netlify.toml](./netlify.toml):
  - SPA fallback rewrites route `/admin`, `/admin/*`, and dynamically published `/courses/*` URLs cleanly to `/index.html`.
  - `/admin` and `/admin/*` responses emit `X-Robots-Tag: noindex, nofollow`.
  - Unknown top-level routes fall through to `404.html` on Netlify with true HTTP `404`.
  - Baseline HTTP security headers and `/assets/*` immutable caching are pre-configured.
- Third-party open-source attribution notices are included in [public/THIRD-PARTY-LICENSES.txt](./public/THIRD-PARTY-LICENSES.txt), displayed at `/licenses`, and served in plain text at `/THIRD-PARTY-LICENSES.txt`.
