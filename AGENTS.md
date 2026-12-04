# AGENTS.md — Repository Engineering & Rebuild Rules

## 1. Document Status & Scope

- **Status:** Supabase Course Management System, Student Enquiry Workflow, and Admin Portal (`/admin`, `/admin/login`, `/admin/dashboard`) implemented across `src/` and `supabase/`.
- **Public UI Preservation:** Public pages (`Home`, `About`, `Courses`, `CourseDetail`, `Placements`, `Contact`, `PrivacyPolicy`, `NotFound`), theme toggle (`1s` Sun-to-Moon), `.bg-dotted-canvas`, and Framer Motion interactions are preserved cleanly while connecting course catalogue and enquiries to Supabase.

---

## 2. Non-Negotiable Constraints

1. **Preserve the Existing UI:**
   - Do not redesign public pages, typography, color palettes, responsive breakpoints, theme transition behavior, or Framer Motion interactions.
   - Keep `Home`, `About`, `Courses`, `CourseDetail`, `Placements`, `Contact`, `PrivacyPolicy`, and `NotFound` visually faithful to the existing baseline.
   - Admin pages (`/admin/login`, `/admin/dashboard`) use a clean light administration theme aligned with existing `--pb-*` typography (`Plus Jakarta Sans` + `Inter`) and tokens.
2. **Confirmed Stack Decisions:**
   - **Frontend:** React + Vite (`react`, `react-dom`, `react-router-dom`, `tailwindcss` v4 via `@tailwindcss/vite`, `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge`, `@supabase/supabase-js`).
   - **Backend & Auth:** Supabase PostgreSQL (`courses`, `course_modules`, `enquiries`, `admin_profiles`), Supabase Storage (`course-images`), Supabase Auth for explicitly provisioned administrators, and `submit-enquiry` Edge Function / RPC.
3. **Zero Fabrication Policy:**
   - Never fabricate placement metrics, partner companies, testimonials, instructor/mentor bios, or live dashboard counts.
4. **Database Integrity:**
   - Deleting a course cascades `course_modules` (`ON DELETE CASCADE`) while preserving student enquiries (`course_id` uses `ON DELETE SET NULL` alongside stored `course_name`).
5. **Project Protection & Git Discipline:**
   - Check `git status` before work; never `git reset --hard`, overwrite uncommitted work, or delete baseline code.

---

## 3. Supabase Security Non-Negotiables

1. **Public Enquiry Boundary (`anon`):**
   - Public visitors (`anon` role) MUST NOT be granted `SELECT`, `INSERT`, `UPDATE`, `DELETE`, or enumeration access to `public.enquiries`.
   - Validate all fields both in the browser (`src/utils/validation.js`) and on the trusted server-side boundary (`supabase/functions/submit-enquiry/index.ts` + `public.submit_enquiry` `SECURITY DEFINER` RPC with `private.enquiry_rate_limits`).
   - Never display a success banner until server persistence confirms success.
2. **Administrator Authorization (`authenticated`):**
   - Disable self-service public administrator sign-up (`enable_signup = false`).
   - Never use user-editable `auth.users.raw_user_meta_data` or frontend React guards as security boundaries.
   - Authorize every admin query/mutation in PostgreSQL RLS using `public.is_admin()` backed by `public.admin_profiles` (`is_active = true`).
3. **Secrets & Environment Variables:**
   - Never store `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or JWT signing secrets in `VITE_*` variables or frontend files.
   - Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SITE_URL` may appear in frontend builds.
4. **Reproducible Schema Changes:**
   - All tables, constraints, functions, grants, triggers, Storage policies, and RLS policies live in version-controlled SQL migrations under `supabase/migrations/`.

---

## 4. Coding & Verification Conventions

- Keep existing SEO prerendering (`vite build && vite build --ssr src/entry-server.js --outDir dist-ssr && node scripts/prerender.mjs`) functional for public routes; ensure `/admin*` routes are marked `noindex, nofollow` and excluded from `sitemap.xml` and `robots.txt`.
- Keep linting clean (`npm run lint` via `oxlint`, config `.oxlintrc.json`), run unit/security checks (`npm test`), and verify production builds (`npm run build`).
