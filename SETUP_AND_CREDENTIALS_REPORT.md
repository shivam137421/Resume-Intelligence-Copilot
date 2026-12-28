# SETUP_AND_CREDENTIALS_REPORT.md

This report documents every external service, environment variable, database setup step, and third-party integration required by **Resume Intelligence Copilot (ResumeSync)**, based directly on an audit of `src/`, `server/`, `supabase/schema.sql`, `.env.example`, and `.env`.

> [!NOTE]
> Actual secret values are never printed in this document. `.env` is excluded from Git tracking via `.gitignore`.

---

## Quick Classification Summary

- **Already Configured (Ready in `.env`)**:
  - `PORT` (`3001`)
  - `NODE_ENV` (`development`)
  - `VITE_SUPABASE_URL` (Supabase project endpoint populated)
  - `VITE_SUPABASE_ANON_KEY` (Supabase public anon key populated)
  - `SUPABASE_SERVICE_ROLE_KEY` (Migrated securely into `.env`; see usage note below)
- **Missing / Placeholder in `.env` (Optional or Dashboard-Driven)**:
  - `GEMINI_API_KEY` (Optional — enables live Google Gemini 2.5 Flash AI & Screenshot Vision OCR; offline heuristic engine runs cleanly without it)
  - `GOOGLE_CLIENT_ID` (Optional / Informational in backend `/api/config-status`; real Google sign-in requires configuring OAuth credentials inside **Supabase Dashboard -> Authentication -> Google**)
  - `GOOGLE_CLIENT_SECRET` (Optional / Informational in backend `/api/config-status`; must be stored inside **Supabase Dashboard -> Authentication -> Google** and kept strictly out of frontend bundles)
- **Manual Dashboard Configurations Required for Full Real-World Operation**:
  1. Execute `supabase/schema.sql` in **Supabase SQL Editor** (creates 7 tables, `handle_new_user` trigger, GIN indexes, and RLS policies).
  2. Configure **Supabase Auth Email & Redirect URLs** (and disable email confirmation during local testing if immediate sign-in without email verification is preferred).
  3. Enable **Google OAuth Provider** in Supabase Dashboard + Google Cloud Console (only if one-click Google sign-in is needed).
  4. Configure hosting environment variables (`VITE_` client vars vs private backend vars) when deploying to Vercel / Render / Railway.
- **Services Requiring Zero Credentials**:
  - GitHub public profile & repository scraping (`api.github.com`)
  - Codeforces public user info API (`codeforces.com/api/user.info`)
  - LeetCode, CodeChef & GeeksforGeeks handle/URL intelligence extraction
  - PDF / DOCX parsing (`pdf-parse`, `mammoth`)
  - Overleaf LaTeX generation (`server/services/latexService.ts`) & Client PDF export (`html2canvas`, `jspdf`)
  - Deterministic ATS scoring & Resume Health audit (`scoringService.ts`, `healthCheckService.ts`)
  - LocalStorage offline fallback & guest workspace mode
- **Services NOT Used by Codebase (No Credentials Needed)**:
  - OpenAI API / Pinecone / PGVector embeddings (no runtime SDK calls in `src/` or `server/`)
  - Custom SMTP / Resend / SendGrid / Brevo servers (Supabase Auth manages auth emails directly)
  - Supabase Storage buckets (`supabase.storage` is not invoked anywhere in the codebase)

---

## Detailed Credential & Integration Breakdown

### A. Database and Backend

#### 1. Supabase Project URL
- **Why needed**: Initializes the browser Supabase client (`src/services/supabaseClient.ts`) for authentication, profile syncing, resume CRUD, versions, content library, and config diagnostics (`server/routes/api.ts`).
- **Where to obtain**: [Supabase Dashboard](https://supabase.com/dashboard) -> **Project Settings -> API -> Project URL**.
- **Environment variable**: `VITE_SUPABASE_URL`
- **Requirement level**: **Mandatory** for cloud PostgreSQL persistence and authentication (optional only when intentionally running offline/guest fallback).
- **Current status**: **Configured** in `.env`. Needs verification that the referenced Supabase project is active and has `supabase/schema.sql` applied.
- **Scope**: **Frontend (`VITE_`) & Backend config diagnostic**.
- **External setup steps**: Ensure your Supabase project is not paused in the dashboard.

#### 2. Supabase Anon / Publishable Key
- **Why needed**: Authenticates browser requests to Supabase Auth and PostgreSQL tables protected by Row Level Security (`src/services/supabaseClient.ts`).
- **Where to obtain**: Supabase Dashboard -> **Project Settings -> API -> Project API keys (`anon` / `public`)**.
- **Environment variable**: `VITE_SUPABASE_ANON_KEY`
- **Requirement level**: **Mandatory** for Supabase cloud sync & auth.
- **Current status**: **Configured** in `.env`.
- **Scope**: **Frontend (`VITE_`) & Backend config diagnostic**.
- **External setup steps**: Enforce all RLS policies in `supabase/schema.sql` before deploying publicly, since `VITE_` variables are bundled into client JavaScript by Vite.

#### 3. Supabase Service-Role Key
- **Why needed**: Reported by `server/routes/api.ts` (`/api/config-status`) for administrative server readiness checks. All current user data queries execute on the client via authenticated Supabase RLS sessions rather than bypassing RLS with a service-role client.
- **Where to obtain**: Supabase Dashboard -> **Project Settings -> API -> Project API keys (`service_role` secret)**.
- **Environment variable**: `SUPABASE_SERVICE_ROLE_KEY`
- **Requirement level**: **Optional** (only needed if you later add trusted server-side admin/cron routes).
- **Current status**: **Configured** (preserved securely from the original project `.env` into `Resume Intelligence Copilot/.env`; verified never committed to Git).
- **Scope**: **Backend only** (NEVER prefix with `VITE_`).
- **External setup steps**: Rotate this key in Supabase Dashboard immediately if the prior project `.env` was ever shared outside this machine.

#### 4. PostgreSQL Schema, Triggers & Row Level Security
- **Why needed**: Application cloud persistence (`src/services/supabaseClient.ts`, `src/context/AuthContext.tsx`, `src/context/ResumeContext.tsx`) queries 7 tables: `profiles`, `resumes`, `resume_versions`, `content_library`, `jd_analyses`, `job_applications`, and `user_settings`, plus trigger `handle_new_user` on `auth.users`.
- **Where to apply**: Supabase Dashboard -> **SQL Editor -> New query** -> run [`supabase/schema.sql`](./supabase/schema.sql).
- **Environment variable**: None (uses `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`).
- **Requirement level**: **Mandatory** for cloud persistence.
- **Current status**: **Needs manual dashboard verification/execution**.

#### 5. Backend Server Port & Environment Mode
- **Why needed**: Configures the Express server (`server/index.ts`, Vite dev proxy target `http://localhost:3001` in `vite.config.ts`).
- **Where to obtain**: Local runtime / hosting provider env configuration.
- **Environment variables**: `PORT` (default `3001`), `NODE_ENV` (`development` or `production`).
- **Requirement level**: **Mandatory** (with safe defaults in `server/index.ts`).
- **Current status**: **Configured** in `.env`.
- **Scope**: **Backend only**.

---

### B. AI Integrations

#### 1. Google Gemini API Key (`gemini-2.5-flash`)
- **Why needed**: Powers live conversational Resume Copilot answers (`POST /api/ai/chat`), resume text structure parsing (`POST /api/extract`), PNG/JPG/WebP screenshot Vision OCR (`extractTextFromImageBase64`), JD requirement extraction (`POST /api/ai/jd-analyze`), bullet rewriting (`POST /api/ai/optimize-bullets`), and FAQ replies (`POST /api/ai/faq`) inside `server/services/aiService.ts` using `@google/generative-ai`.
- **Where to obtain**: [Google AI Studio](https://aistudio.google.com/) -> **Get API Key -> Create API Key**.
- **Environment variable**: `GEMINI_API_KEY`
- **Requirement level**: **Optional for basic operation / Mandatory for live LLM & Image Vision OCR**. When omitted, `AIService` cleanly activates the deterministic local heuristic parser and scoring fallback.
- **Current status**: **Missing** (empty in `.env`).
- **Scope**: **Backend only** (NEVER prefix with `VITE_`).
- **External setup steps**: Enable the Generative Language API in Google AI Studio and set usage quotas/billing if expecting high traffic.

---

### C. Authentication

#### 1. Email & Password Authentication (Supabase Auth)
- **Why needed**: Enables `loginWithEmail`, `signupWithEmail`, and `logout` in `src/context/AuthContext.tsx` via Supabase Auth.
- **Where to obtain**: Supabase Dashboard -> **Authentication -> Providers -> Email**.
- **Environment variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **Requirement level**: **Mandatory** for real user accounts.
- **Current status**: Client code configured; **needs verification in Supabase Auth settings**.
- **Scope**: **Frontend + Supabase Dashboard**.
- **External setup steps**: Confirm Email provider is enabled. Configure Site URL (`http://localhost:5173` locally, your domain in production) and Redirect URLs under **Authentication -> URL Configuration**.

#### 2. Google OAuth 2.0 Credentials
- **Why needed**: One-click **"Sign In with Google"** button (`supabase.auth.signInWithOAuth({ provider: 'google' })` in `src/context/AuthContext.tsx` and `src/components/auth/AuthModal.tsx`), plus `/api/config-status` readiness reporting (`server/routes/api.ts`).
- **Where to obtain**: [Google Cloud Console](https://console.cloud.google.com/) -> **APIs & Services -> Credentials -> Create OAuth client ID (Web application)**, then enter the Client ID & Secret into **Supabase Dashboard -> Authentication -> Providers -> Google**.
- **Environment variables**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional local config flags for `/api/config-status`; Supabase stores the active OAuth credentials in the cloud).
- **Requirement level**: **Optional** (required only if Google social login is used).
- **Current status**: **Missing** in `.env` and **requires manual dashboard setup** in Google Cloud Console + Supabase Dashboard.
- **Scope**: Google Console Secret & `GOOGLE_CLIENT_SECRET` are **strictly backend / Supabase Dashboard only**.
- **External setup steps**:
  1. In Google Cloud Console Authorized JavaScript origins add `http://localhost:5173`, `http://localhost:3001`, and your production domain.
  2. In Google Cloud Console Authorized redirect URIs add `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`.
  3. Enable Google provider in Supabase Auth and paste the Client ID + Client Secret.
  4. Add `http://localhost:5173/**` (and production `https://yourdomain/**`) to Supabase Auth Redirect URLs.

---

### D. Email and Communication

- **Codebase Audit Result**: Zero SMTP libraries (`nodemailer`) or transactional email SDKs (`resend`, `@sendgrid/mail`, `brevo`) exist in `package.json`, `src/`, or `server/`.
- **Account Emails (Verification & Password Reset)**: Managed directly by **Supabase Auth** built-in mailer (default sandbox rate-limited SMTP, or custom SMTP configured inside Supabase Dashboard -> **Project Settings -> Authentication -> SMTP Settings** for production delivery).
- **Action needed**: Only configure custom SMTP inside Supabase Dashboard if deploying to real external users beyond Supabase's default auth email rate limit.

---

### E. Deployment and External Platforms

- **Frontend Hosting (e.g., Vercel / Netlify)**:
  - Root directory: repository root (`./`)
  - Build command: `npm run build`
  - Output directory: `dist`
  - Client env vars to add: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Backend Hosting (e.g., Render / Railway / Fly.io)**:
  - Build command: `npm install && npm run build:server`
  - Start command: `npm start`
  - Server env vars to add: `PORT`, `NODE_ENV=production`, `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (optional), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (optional)
  - Note: Configure your frontend host rewrite/proxy (`/api/*` -> backend API URL) if frontend and backend are deployed on separate origins.

---

### F. Other Integrations (No Credentials Required)

1. **GitHub REST API (`server/services/profileScraperService.ts`)**: Queries `https://api.github.com/users/:username` and `/repos` unauthenticated. Works out of the box (60 requests/hour anonymous limit per server IP).
2. **Codeforces Public API (`server/services/profileScraperService.ts`)**: Queries `https://codeforces.com/api/user.info?handles=...` unauthenticated.
3. **LeetCode, CodeChef & GeeksforGeeks (`server/services/profileScraperService.ts`)**: URL handle parsing and skill mapping without external API keys.
4. **In-Process Document & Export Engines**: `pdf-parse`, `mammoth`, `latexService.ts`, `html2canvas`, and `jspdf` require zero external API credentials.

---

## What I Need to Provide Next

Provide items one at a time in priority order below so remaining live integrations can be verified cleanly:

1. **Confirm Supabase Schema & Auth Dashboard Status (Mandatory for Cloud Sync & Login)**: Confirm whether `supabase/schema.sql` has already been executed in your Supabase SQL Editor and whether Email auth / Redirect URLs are active on the configured project.
2. **Google Gemini API Key (`GEMINI_API_KEY`) (Required only for live LLM & Image OCR)**: Share your Google AI Studio key so I can place it in `.env` and enable Gemini 2.5 Flash Copilot, JD extraction, bullet optimization, and screenshot OCR (without it, heuristic mode remains active).
3. **Google OAuth Client ID & Secret + Supabase Provider Toggle (Optional, for "Continue with Google")**: Enable the Google provider inside Supabase Auth using your Google Cloud Console Web OAuth client (with callback URL `https://<project-ref>.supabase.co/auth/v1/callback`), and optionally provide `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` for backend `/api/config-status` reporting.
4. **Target Production Hosting Domains (Optional, only when ready to deploy)**: Share your intended Vercel/Netlify frontend URL and Render/Railway backend URL so deployment proxy rules and Supabase/OAuth redirect URLs can be finalized.
