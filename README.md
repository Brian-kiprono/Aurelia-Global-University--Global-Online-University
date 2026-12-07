# Aurelia Global University Platform

A complete, full-stack-architected **Global Online University** ecosystem built with **React 19, TypeScript, Vite, Tailwind CSS v4, Zod, React Hook Form, Zustand, and Supabase (PostgreSQL + Auth + Storage + Row Level Security)**.

---

## 1. Project Introduction & Product Vision

Aurelia Global University is designed as an end-to-end digital higher-education platform—not a static marketing showcase. It provides a public academic catalog, structured multi-course learning paths, a dedicated video/reading/assessment learning environment, and **three role-isolated workspaces** for **Students**, **Instructors**, and **University Administrators**.

All institutional branding (university name, tagline, support contacts, accreditation notice, default currency, and default language) is centrally configured and editable from the Administrator Settings console.

---

## 2. Feature Overview

### Public University Portal
- **Editorial Homepage (`/`)**: Campus overview, live catalog search, academic categories, featured courses, structured learning paths, faculty directory, certificate verification preview, and FAQ.
- **Course Catalog (`/courses`)**: Real-time keyword search, category, difficulty, language, duration, and tuition-tier filters, sorting, and pagination.
- **Course Detail Pages (`/courses/:slug`)**: Expandable module/lesson syllabus, learning outcomes, prerequisites, real enrollment workflows (duplicate-protected), student reviews, and related courses.
- **Learning Paths (`/paths`)**: Multi-course degree-track programs with track enrollment and aggregate progress tracking.
- **Public Credential Verification (`/verify/:code?`)**: Lookup any certificate ID (`AGU-2026-INTR-EL98A2` sample) to verify recipient, course, grade standing, issue date, and valid/revoked status, with downloadable PDF export.

### Student Workspace (`/student/*`) & Lesson Player (`/learn/:courseSlug/:lessonId?`)
- **Overview & Statistics**: Calculated directly from persisted enrollments, completed lessons, quiz scores, and earned certificates.
- **Interactive Lesson Player**: Native HTML5 `<video>` player with resume timestamp persistence, playback speeds (`0.75x`–`2x`), captions toggle, keyboard shortcuts (`Space`, `←`/`→`, `M`, `F`), personal notes per lesson, downloadable study guides, and lesson Q&A discussions.
- **Assignments & Submissions**: Text responses + validated file attachments, deadline & late-status checks, faculty grades, and feedback.
- **Quizzes & Assessments**: Supports Multiple Choice, Multiple Select, True/False, Fill-in-the-Blank (auto-graded), and Short Answer questions with attempt limits and detailed review feedback.
- **Downloadable PDF Certificates**: Generated from genuine verified completion records via `jsPDF`.

### Instructor Studio (`/instructor/*`)
- **Course & Curriculum Creator**: Create courses with Zod validation, add modules, add Video/Reading/Assignment/Quiz lessons, attach graded quizzes, save drafts, and submit courses for administrator approval.
- **Grading Queue**: Inspect student submissions and attachments, assign scores, and write feedback (automatically notifies the student and triggers certificate eligibility checks).
- **Cohort Management & Announcements**: Track enrolled student progress and broadcast course announcements.

### Administrator Console (`/admin/*`)
- **University Analytics & Audit Logs**: Live metrics derived from database records plus immutable-style governance audit logs.
- **Course Approval Queue**: Approve & publish, reject with written reasons, unpublish, or archive courses.
- **User & Role Governance**: Search users, update roles (`student` / `instructor` / `admin`), suspend or reactivate accounts.
- **Categories, Learning Paths & Certificates**: Safe dependency-checked category deletion, learning path creation, and certificate revocation/restoration.
- **Centralized Institutional Settings**: Update university name, branding, registration rules, course approval requirements, default language, and currency.

---

## 3. Screenshots

> Replace placeholders with production captures prior to public repository launch:
> - `[Public University Homepage & Catalog]`
> - `[Interactive Lesson Player & Quiz Engine]`
> - `[Instructor Course Studio & Grading Queue]`
> - `[Administrator Governance Console & PDF Certificate]`

---

## 4. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (Strict Mode), Vite 8, React Router |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`), Fraunces + Plus Jakarta Sans + IBM Plex Mono |
| **Forms & Validation** | React Hook Form + Zod (`@hookform/resolvers`) |
| **State Management** | Zustand |
| **PDF Generation** | `jspdf` |
| **Backend & Database** | Supabase PostgreSQL, Supabase Auth, Supabase Storage, Supabase Edge Functions, PostgreSQL RLS |
| **Testing** | Vitest, Testing Library (`jsdom`) |
| **Hosting** | Vercel / Netlify (`vercel.json` & `netlify.toml` included) |

---

## 5. Runtime Modes (Honest Local vs. Connected Backend)

| Mode | Trigger | Behavior |
| :--- | :--- | :--- |
| **Local Development Mode** | `VITE_SUPABASE_URL` is unset | Runs immediately using browser **IndexedDB** persistence and clearly labeled sample university courses/accounts. Displays an explicit mode banner. |
| **Connected Backend Mode** | `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` set | Switches authentication, database reads/writes, RLS enforcement, and certificate RPCs to your live Supabase project. |
| **Production Mode** | `npm run build` with Supabase env vars | Optimized static bundle (`dist/`) deployed to Vercel or Netlify with strict CSP, HSTS, and SPA routing. |

---

## 6. Folder Structure

```text
├── public/
├── src/
│   ├── components/
│   │   ├── auth/            # ProtectedRoute role guard
│   │   ├── feedback/        # Global ErrorBoundary & ToastContainer
│   │   ├── layout/          # TopNav, Footer, WorkspaceShell
│   │   └── ui/              # Resilient CourseArtwork component
│   ├── config/              # env.ts, university.ts, i18n.ts
│   ├── data/                # seedData.ts (clearly marked sample records)
│   ├── features/
│   │   ├── admin/           # AdminDashboardPage
│   │   ├── auth/            # SignIn, SignUp, ResetPassword
│   │   ├── instructor/      # InstructorDashboardPage & Course Studio
│   │   ├── learning/        # LessonPlayerPage & LessonVideoPlayer
│   │   ├── public/          # Home, Catalog, CourseDetail, Paths, Faculty, Verify, Legal
│   │   └── student/         # StudentDashboardPage
│   ├── schemas/             # Zod validation schemas
│   ├── services/
│   │   ├── supabase/        # Conditional Supabase client
│   │   └── universityService.ts
│   ├── stores/              # Zustand global app & session store
│   ├── types/               # Strict TypeScript domain models
│   └── utils/               # Academic grading, progress, eligibility & PDF generator
├── supabase/
│   ├── functions/           # verify-certificate & stripe-webhook Edge Functions
│   ├── migrations/          # 001_initial_schema.sql, 002_rls_policies.sql, 003_storage_buckets.sql
│   └── seed.sql             # Initial categories & learning paths
├── tests/                   # Vitest unit & workflow integration tests
├── .env.example
├── netlify.toml
├── vercel.json
└── vitest.config.ts
```

---

## 7. Prerequisites & Local Installation (Windows VS Code & macOS/Linux)

- **Node.js**: v20.x or v22.x LTS recommended
- **Package Manager**: `npm` (bundled with Node.js)

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd aurelia-global-university

# 2. Install dependencies
npm install

# 3. Copy environment template (optional for Local Dev Mode; required for Supabase)
copy .env.example .env.local   # Windows Command Prompt / PowerShell: cp .env.example .env.local

# 4. Start local development server on http://localhost:3000
npm run dev
```

---

## 8. Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite development server on port 3000 |
| `npm run build` | Builds production bundle into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run typecheck` | Runs strict TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Runs TypeScript static verification |
| `npm run test` | Executes Vitest unit & integration test suites |

---

## 9. Supabase Setup, Migrations & Storage

1. Create a free project at [supabase.com](https://supabase.com).
2. In the **Supabase SQL Editor**, execute the migration files in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_storage_buckets.sql`
   - `supabase/seed.sql`
3. Copy your Project URL and Anon Key into `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
4. **Never** place `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, or `RESEND_API_KEY` into `VITE_*` variables. Configure them exclusively in Supabase Edge Function secrets or server environment settings.

---

## 10. Optional External Services Reference

| Service | Env Variables | Free Tier? | Fallback When Unconfigured |
| :--- | :--- | :--- | :--- |
| **Google OAuth** | `VITE_ENABLE_GOOGLE_AUTH=true` | Yes | Standard email/password auth active; Google button hidden. |
| **Stripe Payments** | `VITE_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Yes (test mode) | Free courses enroll immediately; paid courses show payment configuration boundary. |
| **Transactional Email** | `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | Yes | In-app notifications remain fully functional. |
| **Video Streaming CDN** | `VITE_VIDEO_PROVIDER` | Varies | Native HTML5 `<video>` playback + chaptered lecture canvas. |

---

## 11. Deployment (Vercel & Netlify)

### Vercel
1. Push repository to GitHub and import into Vercel.
2. Build Command: `npm run build` · Output Directory: `dist`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Project Environment Variables.
4. `vercel.json` automatically configures SPA rewrites and security headers (`CSP`, `HSTS`, `X-Content-Type-Options`, `Referrer-Policy`).

### Netlify
1. Connect GitHub repository in Netlify.
2. `netlify.toml` automatically configures build command, `dist` publish directory, SPA `200` redirect, and security headers.

---

## 12. Security Considerations

- Row Level Security (`002_rls_policies.sql`) isolates student submissions, private notes, grades, and role assignments (`user_roles` cannot be self-escalated).
- Certificates are issued only after server/service validation of 100% syllabus completion, assignment grading, and quiz passing thresholds.
- File uploads validate allowed extensions and byte size limits before processing.
- Public certificate verification (`verify_certificate_by_code`) exposes only verification fields—never student email addresses or private academic history.

---

## 13. License

Released under the [MIT License](./LICENSE).
