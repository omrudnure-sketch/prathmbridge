# 00 — Project Overview

> [!NOTE]
> **Implementation Update:** The Supabase backend, Course Management System (`courses`, `course_modules`, `course-images` Storage), Student Enquiry Management (`enquiries`, `submit-enquiry` Edge Function + RPC), and Admin Portal (`/admin`, `/admin/login`, `/admin/dashboard` verified via `admin_profiles`) have been implemented. Refer to [README.md](../README.md) and [supabase/README.md](../supabase/README.md) for deployment and provisioning steps; earlier draft specifications in `docs/05`–`docs/12` reflect the initial pre-course-CMS enquiry-only proposal.

## 1. Verified Facts (Current Repository State)

- **Project Name:** `PrathamBridge` (package name `prathambridge-1` in `package.json:2`).
- **Repository Origin:** Local `main` tracking `origin/main` at commit `2c1cde8` (`https://github.com/omrudnure-sketch/prathambridge1.git`). Working tree is clean at Phase A inspection (`git status -sb` -> `## main...origin/main`).
- **Nature of Current Application:** Frontend-only marketing, course-catalog, and enquiry website targeting college engineering students and recent graduates.
  - Built with React `19.3.1`, Vite `8.4.0`, Tailwind CSS `4.3.5` (`@tailwindcss/vite`), React Router `7.18.7`, and Framer Motion `14.14.0`.
  - Pre-renders `29` static HTML files (`28` indexable routes + `404.html`) at build time via `vite build --ssr` (`src/entry-server.js`) + `scripts/prerender.mjs`.
  - Currently delivers student enquiry submissions strictly client-side to Web3Forms (`https://api.web3forms.com/submit` via `src/utils/submitEnquiry.js`) using `VITE_WEB3FORMS_ACCESS_KEY`. There is **no database**, **no persistence/audit trail**, **no server-side validation/rate limiting**, and **no admin panel** to list, review, assign, or manage incoming student enquiries.
- **Existing Documentation in Repo:**
  - `README.md` (quick start, `.env.example` notes, build/prerender commands, Vercel/Netlify deployment overview).
  - `.env.example` (lists `VITE_WEB3FORMS_ACCESS_KEY=` and `VITE_SITE_URL=`).
  - `public/THIRD-PARTY-LICENSES.txt`, `public/robots.txt`, `public/sitemap.xml` (pre-launch fallback template).

## 2. Proposed Rebuild Goal & Scope

The rebuild preserves **100% of the existing public UI, content structure, SEO prerendering pipeline, and visual design** while replacing the client-only Web3Forms submission path with a verifiable, security-hardened **Supabase** backend and adding a role-authorized **Administrator Panel**.

### Target Capabilities
1. **Public Website Preservation (Zero Redesign):** All public pages (`/`, `/about`, `/courses`, `/courses/:slug`, `/placements`, `/contact`, `/privacy-policy`, and `/404`), components, theme transitions (`1s` Sun-to-Moon), fixed dotted canvas, and Framer Motion interactions remain intact.
2. **Durable Enquiry Persistence:** Enquiry submissions validate both in the browser (`src/utils/validation.js`) and on a trusted server boundary in Supabase before showing confirmation to the student.
3. **Privacy-Preserving Anonymous Submission:** Public visitors can submit enquiries cleanly without ever gaining read, enumerate, update, or delete privileges over existing enquiries.
4. **Provisioned Admin Operations:** Authorized staff authenticate with Supabase Auth and manage enquiries (`new`, `in_review`, `contacted`, `enrolled`, `archived`, `spam`), internal notes, and audit logs under strict PostgreSQL RLS.

## 3. Document Map

| File | Responsibility |
|---|---|
| `AGENTS.md` | Engineering rules, preservation guardrails, security non-negotiables, phase gates |
| `docs/00_Project_Overview.md` | High-level summary, current vs target state, index of specs |
| `docs/01_Existing_UI_Audit.md` | Full inventory of routes, 49 `src/` files, assets, scripts, interactions, and mock data |
| `docs/02_Product_Spec.md` | Public user journeys, admin capabilities, data honesty & compliance requirements |
| `docs/03_UI_Design_System.md` | CSS variables, colors, typography, layout rhythm, animations, and admin UI styling rules |
| `docs/04_Architecture_and_Tech_Stack.md` | Frontend architecture, Supabase backend boundary evaluation, auth & SSR interaction |
| `docs/05_Database_Schema.md` | Proposed PostgreSQL tables, indexes, constraints, triggers, and ER layout |
| `docs/06_Enquiry_Workflow.md` | End-to-end validation, submission contract, spam/rate-limit handling, and error states |
| `docs/07_Admin_Panel_Spec.md` | Admin routes (`/admin/login`, `/admin`), workflows, filtering, status management, audit log |
| `docs/08_Security_and_Permissions.md` | RLS policies, least-privilege grants, auth provisioning, revocation & threat matrix |
| `docs/09_Testing_and_Acceptance.md` | Automated lint/build/SEO/security/UI test suite and acceptance criteria |
| `docs/10_Deployment_and_Environment.md` | Env vars, Vercel/Netlify hosting updates, migrations, DNS & pre-launch checks |
| `docs/11_Implementation_Plan.md` | Phase D–H sequenced execution tasks and recovery/branching strategy |
| `docs/12_Decision_Log.md` | Confirmed decisions, evaluated alternatives, assumptions, and open client questions |

## 4. Assumptions & Unresolved Questions

- **Assumption:** During migration (Phase D+), the existing repository code remains recoverable on branch `main` while rebuild changes occur on a dedicated branch or fresh working copy before merging.
- **Open Question:** See `docs/12_Decision_Log.md` (Section 4) regarding final production domain (`VITE_SITE_URL`), email notifications on enquiry submission (Web3Forms dual-write vs Supabase Edge Function + email provider vs Admin-panel-only polling), Cloudflare Turnstile/CAPTCHA preference, and real contact/team/placement records.
