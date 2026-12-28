# CHECKPOINTS.md — RESUMESYNC (RESUME INTELLIGENCE COPILOT)

This document establishes **40 granular, progressive development checkpoints** spanning from architectural setup to production launch. All 40 checkpoints have been consolidated into this standalone `Resume Intelligence Copilot/` directory.

---

## Foundation (Checkpoints 01–05)

### Checkpoint 01 — Project Architecture & Monorepo Initialization
- **Goal**: Initialize clean fullstack workspace architecture separating reference and standalone project structures.
- **Features**: Dual-folder layout (`full-project/` and `Resume Intelligence Copilot/`), root documentation, TypeScript configuration.
- **Files/Folders**: `package.json`, `tsconfig.json`, `tsconfig.server.json`, `vite.config.ts`, `BUILD_PROMPT.md`, `PROJECT_OVERVIEW.md`.
- **Dependencies**: React 19, Vite 6, Node.js, Express, TypeScript 5.
- **Concepts to Understand**: Fullstack TypeScript monorepo, build pipelines, client/server module resolution.
- **Expected Working Result**: Both frontend and backend compile cleanly with zero TypeScript errors.
- **Testing Checklist**: Run `npm run build` and `npm run build:server`.
- **Completion Criteria**: Clean build output generated in `dist/` and `dist-server/`.
- **Suggested Git Commit**: `chore: initialize fullstack project architecture and dual-directory structure`

### Checkpoint 02 — Development Environment & Server Orchestration
- **Goal**: Configure concurrent development runner for Vite frontend and Express Node.js backend.
- **Features**: Live hot-module reloading on client (`vite`) and server auto-restart with `tsx watch`.
- **Files/Folders**: `server/index.ts`, `package.json`.
- **Dependencies**: `concurrently`, `tsx`, `cors`, `dotenv`.
- **Concepts to Understand**: Concurrently managed dev processes, CORS middleware, proxy routing.
- **Expected Working Result**: Single command `npm run dev` boots both client (`:5173`) and API (`:3001`).
- **Testing Checklist**: Verify `/health` endpoint returns `{ status: 'ok' }`.
- **Completion Criteria**: Dev servers boot concurrently without port collisions.
- **Suggested Git Commit**: `chore(dev): configure concurrent development server and hot reload orchestration`

### Checkpoint 03 — Environment Variables & Security Matrix
- **Goal**: Establish strict environment secret separation and safe placeholder templates.
- **Features**: Root `.env` configuration, safe `.env.example`, `.gitignore` rules preventing credential leaks.
- **Files/Folders**: `.env`, `.env.example`, `.gitignore`, `ANTIGRAVITY_SETUP.md`.
- **Dependencies**: `dotenv`.
- **Concepts to Understand**: Public `VITE_` client variables vs private server secrets, git secrecy hygiene.
- **Expected Working Result**: Credentials loaded on server; `.env` completely ignored by Git.
- **Testing Checklist**: Inspect `.gitignore` contains `.env`; verify `.env.example` has zero real keys.
- **Completion Criteria**: Zero secrets exposed in client-side bundles or public files.
- **Suggested Git Commit**: `chore(config): configure secure environment variable matrix and gitignore`

### Checkpoint 04 — Design System & Modern UI Foundation
- **Goal**: Build modern Tailwind CSS design system with custom brand palette and dark mode slate aesthetics.
- **Features**: Custom color tokens, glassmorphic headers, responsive layouts, custom scrollbars.
- **Files/Folders**: `src/index.css`, `tailwind.config.js`, `postcss.config.js`.
- **Dependencies**: `tailwindcss`, `autoprefixer`, `postcss`, `lucide-react`.
- **Concepts to Understand**: CSS variable tokenization, responsive breakpoints, Tailwind utility abstractions.
- **Expected Working Result**: Consistent typography (Inter), dark slate UI, and crisp Lucide icons.
- **Testing Checklist**: Verify typography and color rendering across mobile, tablet, and desktop viewports.
- **Completion Criteria**: Application renders polished SaaS interface with zero unstyled elements.
- **Suggested Git Commit**: `feat(ui): implement design system, typography tokens, and responsive layout shell`

### Checkpoint 05 — Application Shell & Navigation Engine
- **Goal**: Create persistent application header, navigation tabs, autosave indicators, and active tab routing.
- **Features**: Navigation bar with status badges, tab switching, and version selector dropdown.
- **Files/Folders**: `src/App.tsx`, `src/components/layout/Navbar.tsx`.
- **Dependencies**: `lucide-react`, React State.
- **Concepts to Understand**: State-driven workspace switching without jarring page refreshes.
- **Expected Working Result**: Instant navigation between Dashboard, Editor, LaTeX, Preview, and Intelligence views.
- **Testing Checklist**: Click all navigation tabs; verify smooth transition without state loss.
- **Completion Criteria**: Navigation persists active resume state across all 8 workspace tabs.
- **Suggested Git Commit**: `feat(nav): implement workspace navigation bar and tab router`

---

## Authentication & Backend (Checkpoints 06–10)

### Checkpoint 06 — Supabase Client Configuration & Fallback Engine
- **Goal**: Establish resilient Supabase client initialization with seamless local offline fallback.
- **Features**: Dynamic client instantiation, connection detection, guest session fallback.
- **Files/Folders**: `src/services/supabaseClient.ts`, `src/context/AuthContext.tsx`.
- **Dependencies**: `@supabase/supabase-js`.
- **Concepts to Understand**: Client-side BaaS integration, offline-first fallback architecture.
- **Expected Working Result**: App functions seamlessly whether Supabase is connected or offline.
- **Testing Checklist**: Test app with and without Supabase credentials in `.env`.
- **Completion Criteria**: Zero crashes when running without network or invalid keys.
- **Suggested Git Commit**: `feat(supabase): initialize supabase client with offline guest fallback mode`

### Checkpoint 07 — Database PostgreSQL Schema & Row Level Security
- **Goal**: Construct complete relational schema with 7 tables, foreign keys, triggers, and RLS policies.
- **Features**: `profiles`, `resumes`, `resume_versions`, `content_library`, `jd_analyses`, `job_applications`, `user_settings`.
- **Files/Folders**: `supabase/schema.sql`.
- **Dependencies**: PostgreSQL, Supabase UUID extension.
- **Concepts to Understand**: Multi-tenant data isolation, JSONB indexing, PostgreSQL security definers.
- **Expected Working Result**: SQL script executes cleanly in Supabase SQL editor creating all tables and RLS rules.
- **Testing Checklist**: Run schema in Supabase Dashboard; verify tables and policies created.
- **Completion Criteria**: All 7 tables have RLS enabled with `auth.uid() = user_id` policies.
- **Suggested Git Commit**: `feat(db): design postgresql schema with row level security policies`

### Checkpoint 08 — Email & Password Authentication Flow
- **Goal**: Implement secure user registration, login, logout, and session persistence.
- **Features**: Email sign up with metadata, login authentication, auth modal UI, error alerts.
- **Files/Folders**: `src/components/auth/AuthModal.tsx`, `src/context/AuthContext.tsx`.
- **Dependencies**: Supabase Auth, React Context.
- **Concepts to Understand**: JWT session handling, auth state listeners, async form validation.
- **Expected Working Result**: Users can register an account, log in, view active user avatar, and log out.
- **Testing Checklist**: Create new test user; verify session persists on page refresh.
- **Completion Criteria**: Auth modal provides real-time validation, loading indicators, and error feedback.
- **Suggested Git Commit**: `feat(auth): implement email sign up, sign in, and persistent session management`

### Checkpoint 09 — Google OAuth Authentication Integration
- **Goal**: Connect Google OAuth provider for one-click social authentication.
- **Features**: OAuth initiation, redirect handling, user profile syncing.
- **Files/Folders**: `src/components/auth/AuthModal.tsx`, `src/context/AuthContext.tsx`, `ANTIGRAVITY_SETUP.md`.
- **Dependencies**: Supabase OAuth.
- **Concepts to Understand**: OAuth 2.0 authorization code flow, third-party consent screens.
- **Expected Working Result**: Clicking "Sign In with Google" redirects to Google consent and returns authenticated.
- **Testing Checklist**: Test Google OAuth trigger and documented redirect callback URLs.
- **Completion Criteria**: Documented setup guide in `ANTIGRAVITY_SETUP.md` with zero leaked client secrets.
- **Suggested Git Commit**: `feat(auth): integrate google oauth sign-in and redirect authentication flow`

### Checkpoint 10 — User Profile & Workspace Settings System
- **Goal**: Implement user profile management and customizable editor preferences.
- **Features**: Profile sync (`profiles` table), default template preferences, autosave toggles.
- **Files/Folders**: `src/types/resume.ts`, `src/context/AuthContext.tsx`, `supabase/schema.sql`.
- **Dependencies**: Supabase Database.
- **Concepts to Understand**: User profile triggers (`handle_new_user`), profile metadata enrichment.
- **Expected Working Result**: Profile changes reflect immediately in user avatar and header contact fields.
- **Testing Checklist**: Update profile data; verify persistence in database and local cache.
- **Completion Criteria**: New user registration automatically creates matching `profiles` record.
- **Suggested Git Commit**: `feat(profile): implement user profile synchronization and workspace settings`

---

## Core Application (Checkpoints 11–15)

### Checkpoint 11 — Interactive Dashboard & Workspace Hub
- **Goal**: Build central dashboard displaying resume versions, KPI metrics, recent JD targets, and quick actions.
- **Features**: Match score cards, health score widgets, version count, quick import triggers, prompt shortcuts.
- **Files/Folders**: `src/components/dashboard/Dashboard.tsx`.
- **Dependencies**: `lucide-react`, `ResumeContext`.
- **Concepts to Understand**: Aggregated KPI calculation, dashboard information architecture.
- **Expected Working Result**: Clean overview of career documents with direct routing to editors.
- **Testing Checklist**: Verify all dashboard buttons navigate to corresponding workspace modules.
- **Completion Criteria**: Dashboard displays real-time score summaries from active resume state.
- **Suggested Git Commit**: `feat(dashboard): build workspace dashboard with kpi metrics and quick actions`

### Checkpoint 12 — Resume Data Model & State Management Engine
- **Goal**: Implement robust TypeScript domain types and comprehensive central resume state.
- **Features**: Fully typed `ResumeData`, `HeaderData`, `ExperienceItem`, `ProjectItem`, `EducationItem`, `SkillCategory`.
- **Files/Folders**: `src/types/resume.ts`, `src/context/ResumeContext.tsx`, `src/utils/defaultResume.ts`.
- **Dependencies**: TypeScript, React Context.
- **Concepts to Understand**: Immutability, deep cloning, type safety across client and server.
- **Expected Working Result**: Complete type safety preventing undefined field errors throughout application.
- **Testing Checklist**: Run `npm run build` to verify strict type checking passes.
- **Completion Criteria**: Zero `any` types in core resume domain models.
- **Suggested Git Commit**: `feat(core): establish typed resume data models and default state factory`

### Checkpoint 13 — Resume Creation & Initialization Flow
- **Goal**: Support starting new resumes from scratch or from pre-populated professional templates.
- **Features**: Initial resume factory, title customization, template switching on create.
- **Files/Folders**: `src/utils/defaultResume.ts`, `src/context/ResumeContext.tsx`.
- **Dependencies**: `uuid` generators, default schemas.
- **Concepts to Understand**: Factory pattern for clean domain model instantiation.
- **Expected Working Result**: Users can initialize clean resumes with professional sample defaults.
- **Testing Checklist**: Create new resume; verify all default sections populated properly.
- **Completion Criteria**: New resume contains standard industry sections ready for customization.
- **Suggested Git Commit**: `feat(resume): create resume initialization factory with sample defaults`

### Checkpoint 14 — Dynamic Resume Section Ordering & Structure
- **Goal**: Enable adding, removing, renaming, and toggling resume sections.
- **Features**: Section toggle controls, customizable skill categories, dynamic section lists.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`, `src/types/resume.ts`.
- **Dependencies**: React State.
- **Concepts to Understand**: Dynamic schema rendering, conditional section generation.
- **Expected Working Result**: Disabling or adding a section updates the visual editor and live preview instantly.
- **Testing Checklist**: Add and remove custom sections; verify DOM updates without layout shifts.
- **Completion Criteria**: Empty sections are gracefully omitted from final rendered output.
- **Suggested Git Commit**: `feat(resume): implement dynamic section management and visibility toggles`

### Checkpoint 15 — Bi-Directional Resume Cloud Persistence & Local Autosave
- **Goal**: Synchronize resume state seamlessly to Supabase PostgreSQL with local storage debounced autosave.
- **Features**: Debounced autosaving, visual saving indicator, cloud DB upserting.
- **Files/Folders**: `src/context/ResumeContext.tsx`, `src/services/supabaseClient.ts`.
- **Dependencies**: Supabase Database, LocalStorage API.
- **Concepts to Understand**: Optimistic UI updates, debounced network writes, fallback caching.
- **Expected Working Result**: Edits save automatically within 400ms; status switches to "Saved".
- **Testing Checklist**: Edit any text field; verify "Saving..." turns into green "Saved" badge.
- **Completion Criteria**: Zero data loss upon browser refresh or tab closing.
- **Suggested Git Commit**: `feat(persistence): implement debounced autosave with cloud database synchronization`

---

## Resume Editor (Checkpoints 16–20)

### Checkpoint 16 — Visual Editor Foundation & Undo/Redo Engine
- **Goal**: Build multi-panel structured editor with history stack supporting undo and redo.
- **Features**: Undo/redo pointer stack, section accordion panels, responsive form controls.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`, `src/context/ResumeContext.tsx`.
- **Dependencies**: React State.
- **Concepts to Understand**: Command pattern, immutable state history stack.
- **Expected Working Result**: Users can revert accidental edits using Undo/Redo buttons.
- **Testing Checklist**: Modify text -> Click Undo -> Verify previous value restored.
- **Completion Criteria**: History pointer tracks up to 20 granular state changes safely.
- **Suggested Git Commit**: `feat(editor): build visual editor layout with undo and redo history stack`

### Checkpoint 17 — Header, Contact & Professional Links Editor
- **Goal**: Provide fine-grained editing for personal contact information and verified social links.
- **Features**: Name, title/headline, phone, email, location, LinkedIn, GitHub, LeetCode, portfolio link manager.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`.
- **Dependencies**: `lucide-react`.
- **Concepts to Understand**: Permission-aware contact exposure, link validation patterns.
- **Expected Working Result**: Social links render clean labels and URLs with live preview icons.
- **Testing Checklist**: Add, edit, and delete social links; verify link structure in preview.
- **Completion Criteria**: Supports adding arbitrary custom links with enable/disable switches.
- **Suggested Git Commit**: `feat(editor): implement personal contact and professional links editor`

### Checkpoint 18 — Executive Summary & Categorized Skills Editor
- **Goal**: Build professional summary editor and dynamic technical skills categorization manager.
- **Features**: Summary word counter, skill category creator (Languages, Frameworks, Cloud, Databases), comma-separated tag input.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`.
- **Dependencies**: React State.
- **Concepts to Understand**: Skill taxonomy, ATS keyword parsing, tokenization.
- **Expected Working Result**: Categorized skills render neatly in groups on the live paper canvas.
- **Testing Checklist**: Add new skill category "AI & ML" with skills "PyTorch, TensorFlow"; verify preview.
- **Completion Criteria**: Categories can be renamed, deleted, and populated with arbitrary skills.
- **Suggested Git Commit**: `feat(editor): build executive summary and categorized technical skills editor`

### Checkpoint 19 — Work Experience & Education Timeline Editor
- **Goal**: Construct chronological work experience and education manager with rich achievement bullet support.
- **Features**: Company, role, dates (start/end/present), location, GPA, coursework, dynamic bullet point list.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`.
- **Dependencies**: React State.
- **Concepts to Understand**: Chronological ordering, action-verb bullet phrasing, date consistency.
- **Expected Working Result**: Experience roles display formatted dates and bullet point hierarchies.
- **Testing Checklist**: Add work experience with 3 bullets; edit text; delete 1 bullet; verify preview.
- **Completion Criteria**: Bullet points can be added, reordered, and deleted dynamically per role.
- **Suggested Git Commit**: `feat(editor): implement work experience and education timeline editor`

### Checkpoint 20 — Projects, Certifications & Smart Library Quick-Save
- **Goal**: Build project and certification editors with direct one-click saving to Personal Content Library.
- **Features**: GitHub repo URL, live demo URL, technologies used, bullets, certificate issuer, date, library save button.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`, `src/components/workspace/ContentLibraryView.tsx`.
- **Dependencies**: `ResumeContext`.
- **Concepts to Understand**: Reusable modular career content, portfolio linking.
- **Expected Working Result**: Projects display GitHub/Demo links; clicking "Save to Library" stores item for reuse.
- **Testing Checklist**: Add project -> Click "Save to Content Library" -> Open Library tab -> Verify item appears.
- **Completion Criteria**: Projects and certifications serialize properly into LaTeX and preview.
- **Suggested Git Commit**: `feat(editor): build project and certification editor with content library integration`

---

## Preview & Templates (Checkpoints 21–25)

### Checkpoint 21 — High-Fidelity Live Paper Document Preview
- **Goal**: Render responsive, true-to-scale US Letter / A4 paper document canvas matching print output.
- **Features**: Paper margin rendering, print typography, page overflow protection, live synchronization.
- **Files/Folders**: `src/components/workspace/ResumePreview.tsx`.
- **Dependencies**: Vanilla CSS, React.
- **Concepts to Understand**: Print media simulation, document aspect ratio preservation.
- **Expected Working Result**: Instant visual reflection of all resume edits on a realistic paper canvas.
- **Testing Checklist**: Edit experience bullet in Visual Editor; verify instant reflection in Live Preview.
- **Completion Criteria**: Preview matches exported PDF dimensions with zero element clipping.
- **Suggested Git Commit**: `feat(preview): render live high-fidelity paper document preview canvas`

### Checkpoint 22 — ATS Multi-Template Switching System
- **Goal**: Implement 4 professionally crafted, ATS-compliant resume templates.
- **Features**: **ATS Minimal**, **Modern Engineering**, **Executive**, and **One-Page Clean** templates.
- **Files/Folders**: `src/components/workspace/ResumePreview.tsx`, `src/types/resume.ts`.
- **Dependencies**: CSS Modules / Tailwind.
- **Concepts to Understand**: Separation of content from presentation, ATS parser constraints.
- **Expected Working Result**: Switching template changes layout instantly without altering resume content.
- **Testing Checklist**: Switch through all 4 templates; verify headings, spacing, and styles adjust cleanly.
- **Completion Criteria**: All templates adhere strictly to single-column or ATS-scannable column layouts.
- **Suggested Git Commit**: `feat(templates): implement 4 professional ats-compliant resume templates`

### Checkpoint 23 — Resume Styling & Typography Customization Engine
- **Goal**: Allow users to customize typography fonts, font sizes, margins, and primary accent colors.
- **Features**: Font family switcher (Serif, Sans-Serif), spacing margins (compact/normal/spacious), color palette picker.
- **Files/Folders**: `src/components/workspace/ResumePreview.tsx`, `src/types/resume.ts`.
- **Dependencies**: Tailwind CSS inline styles.
- **Concepts to Understand**: CSS variable token injection, typographical hierarchy.
- **Expected Working Result**: Selected accent color dynamically tints headings and divider lines.
- **Testing Checklist**: Select `#10b981` (emerald) accent; verify section headers and links update color.
- **Completion Criteria**: Typography styles persist in resume state and export configuration.
- **Suggested Git Commit**: `feat(styling): add typography, spacing, and accent color customization controls`

### Checkpoint 24 — Custom Sections & Section Reordering Engine
- **Goal**: Support user-defined custom sections (e.g. Publications, Hackathons, Volunteering, Open Source).
- **Features**: Custom section title editor, subtitle, date, dynamic bullet points, enable/disable switches.
- **Files/Folders**: `src/components/workspace/VisualEditor.tsx`, `src/components/workspace/ResumePreview.tsx`.
- **Dependencies**: React State.
- **Concepts to Understand**: Extensible document schemas, dynamic component rendering.
- **Expected Working Result**: Custom sections render seamlessly in visual forms, paper preview, and LaTeX code.
- **Testing Checklist**: Create "Hackathon Awards" section; verify it renders in preview and LaTeX output.
- **Completion Criteria**: Custom sections support full CRUD operations and export cleanly.
- **Suggested Git Commit**: `feat(sections): implement extensible custom sections and live preview rendering`

### Checkpoint 25 — Targeted Resume Version Management System
- **Goal**: Enable users to create, switch, duplicate, compare, and restore company-specific resume versions.
- **Features**: Version creation modal, version selector dropdown, restore version handler, delete version.
- **Files/Folders**: `src/components/layout/Navbar.tsx`, `src/context/ResumeContext.tsx`.
- **Dependencies**: Supabase Database (`resume_versions`), LocalStorage.
- **Concepts to Understand**: Version branching, snapshot state immutability.
- **Expected Working Result**: Users can maintain separate "Google", "Stripe", and "General" resume versions safely.
- **Testing Checklist**: Save version "Google Backend" -> Edit title to "Stripe" -> Restore "Google Backend" -> Verify state.
- **Completion Criteria**: Switching versions restores full resume data without corrupting master resume.
- **Suggested Git Commit**: `feat(versions): implement targeted resume versioning and snapshot restoration`

---

## Profile & File Intelligence (Checkpoints 26–30)

### Checkpoint 26 — Multi-Source Document Upload & Text Extraction
- **Goal**: Ingest previous resumes in PDF, DOCX, and TXT formats and parse into structured resume schemas.
- **Features**: Multer multipart upload, `pdf-parse` extraction, `mammoth` DOCX parsing, text normalization.
- **Files/Folders**: `server/services/parserService.ts`, `server/routes/api.ts`, `src/services/apiClient.ts`.
- **Dependencies**: `multer`, `pdf-parse`, `mammoth`.
- **Concepts to Understand**: Binary buffer parsing, text cleaning, AST-free document normalization.
- **Expected Working Result**: Uploading a PDF resume populates the Visual Editor with parsed fields.
- **Testing Checklist**: Upload PDF sample; verify full name, contact, skills, and experience extracted.
- **Completion Criteria**: Robust error handling for corrupted files with clear user feedback.
- **Suggested Git Commit**: `feat(parser): implement pdf and docx document extraction and parsing pipeline`

### Checkpoint 27 — Image & Screenshot OCR Vision Processing
- **Goal**: Enable image and screenshot ingestion for resumes and job postings via Gemini Vision OCR.
- **Features**: Image upload handler (`.png, .jpg, .jpeg, .webp`), base64 encoding, Gemini OCR prompt.
- **Files/Folders**: `server/services/parserService.ts`, `server/services/aiService.ts`, `server/routes/api.ts`.
- **Dependencies**: `@google/generative-ai`, `multer`.
- **Concepts to Understand**: Multimodal LLM vision analysis, OCR text structure preservation.
- **Expected Working Result**: Screenshots of resumes or job requirements are converted to plain structured text.
- **Testing Checklist**: Upload PNG screenshot of job posting; verify text extracted cleanly.
- **Completion Criteria**: Graceful fallback message when LLM API key is not configured.
- **Suggested Git Commit**: `feat(ocr): add multimodal image and screenshot text extraction pipeline`

### Checkpoint 28 — GitHub Profile & Repository Scraping Engine
- **Goal**: Extract public repositories, top starred projects, primary languages, and descriptions via GitHub API.
- **Features**: REST API scraper, repo filter (excluding forks), tech stack tag generator, project bullet builder.
- **Files/Folders**: `server/services/profileScraperService.ts`, `server/routes/api.ts`.
- **Dependencies**: Native Fetch, GitHub REST API.
- **Concepts to Understand**: Public API rate limits, repository metadata parsing, skill extraction heuristics.
- **Expected Working Result**: Submitting a GitHub URL returns structured projects with links, stars, and languages.
- **Testing Checklist**: Submit `https://github.com/torvalds`; verify extracted public profile and projects.
- **Completion Criteria**: Generates ProjectItem objects with GitHub URLs, descriptions, and technology chips.
- **Suggested Git Commit**: `feat(scraper): build github profile and repository intelligence extractor`

### Checkpoint 29 — Coding Profile Scrapers (LeetCode, Codeforces, CodeChef, GFG)
- **Goal**: Ingest competitive programming stats, problem solving metrics, and algorithmic competencies.
- **Features**: Codeforces user info fetcher, LeetCode data structure skill generator, CodeChef/GFG extractors.
- **Files/Folders**: `server/services/profileScraperService.ts`, `server/routes/api.ts`.
- **Dependencies**: Native Fetch, Public APIs.
- **Concepts to Understand**: Platform profile URL parsing, competitive programming credential formatting.
- **Expected Working Result**: Extracting a Codeforces/LeetCode handle generates verified algorithmic skills.
- **Testing Checklist**: Submit `https://codeforces.com/profile/tourist`; verify rank and rating extracted.
- **Completion Criteria**: Extracts platform statistics without inventing unearned achievements.
- **Suggested Git Commit**: `feat(scraper): implement competitive coding profile intelligence extractors`

### Checkpoint 30 — Profile Review & User Approval Review Wizard
- **Goal**: Build interactive modal allowing users to inspect, select, and approve extracted profile items before adding.
- **Features**: Checkbox selection for repositories and skills, platform badges, merge into resume action.
- **Files/Folders**: `src/components/workspace/ProfileImportModal.tsx`, `src/services/apiClient.ts`.
- **Dependencies**: `lucide-react`, React State.
- **Concepts to Understand**: User-in-the-loop review principle, non-destructive data merging.
- **Expected Working Result**: Users check desired projects and skills -> Click "Approve" -> Items merged into resume.
- **Testing Checklist**: Import GitHub profile -> Uncheck 1 project -> Click Approve -> Verify only selected added.
- **Completion Criteria**: Users maintain 100% control over what external profile data is added to their resume.
- **Suggested Git Commit**: `feat(wizard): build profile review and user approval import modal`

---

## AI Features (Checkpoints 31–34)

### Checkpoint 31 — Persistent Conversational AI Resume Copilot
- **Goal**: Create persistent context-aware chat copilot executing direct commands and providing resume guidance.
- **Features**: Contextual prompt injection (current resume + target JD), suggested action chips, command parser.
- **Files/Folders**: `src/components/workspace/AICopilotChat.tsx`, `server/services/aiService.ts`.
- **Dependencies**: `@google/generative-ai`, Express API.
- **Concepts to Understand**: Prompt engineering for structured JSON outputs, intent classification.
- **Expected Working Result**: Asking *"Add Python to skills"* executes immediately and updates the resume state.
- **Testing Checklist**: Send command *"Add Docker to my skills"*; verify Docker added to Skills section.
- **Completion Criteria**: Copilot handles both conversational questions and direct modification commands.
- **Suggested Git Commit**: `feat(ai): build conversational ai resume copilot with direct command execution`

### Checkpoint 32 — Floating Career & ATS Help Advisor
- **Goal**: Provide separate, non-intrusive floating chatbot answering general ATS and career questions.
- **Features**: Minimizable floating bubble, preset FAQ chips (*"What is ATS?"*, *"Score breakdown?"*), quick answers.
- **Files/Folders**: `src/components/workspace/FloatingAssistant.tsx`, `server/services/aiService.ts`.
- **Dependencies**: `lucide-react`, React State.
- **Concepts to Understand**: Separation of workspace copilot from general platform FAQ assistant.
- **Expected Working Result**: Clicking floating bubble opens FAQ assistant without altering resume state.
- **Testing Checklist**: Click floating assistant bubble -> Ask "What is ATS?" -> Verify concise explanation.
- **Completion Criteria**: Floating advisor does not modify resume data unless explicitly directed.
- **Suggested Git Commit**: `feat(assistant): implement minimizable floating ats and career faq advisor`

### Checkpoint 33 — Job Description Intelligence & Requirement Extractor
- **Goal**: Analyze job descriptions to extract required skills, preferred technologies, responsibilities, and seniority.
- **Features**: Role details form, JD text analyzer, skill gap identifier, JD history tracker.
- **Files/Folders**: `src/components/workspace/JDIntelligenceView.tsx`, `server/services/aiService.ts`.
- **Dependencies**: `@google/generative-ai`, Express API.
- **Concepts to Understand**: Natural language entity extraction, requirement taxonomies.
- **Expected Working Result**: Pasting a JD generates structured lists of required skills and seniority indicators.
- **Testing Checklist**: Paste software engineer JD; verify extracted required skills and responsibilities.
- **Completion Criteria**: Analysis identifies missing candidate requirements without hallucinating matches.
- **Suggested Git Commit**: `feat(jd): implement job description requirement extraction and analysis engine`

### Checkpoint 34 — AI Resume Bullet Optimization & Diff Patch Review
- **Goal**: Optimize resume bullet points with strong action verbs and quantifiable metrics with diff review.
- **Features**: Action verb enhancer, quantifiable metric injector, Visual Diff Viewer with Accept/Reject controls.
- **Files/Folders**: `src/components/workspace/AIDiffViewer.tsx`, `server/services/aiService.ts`.
- **Dependencies**: `lucide-react`, React State.
- **Concepts to Understand**: Side-by-side diffing, patch lifecycle (pending, applied, rejected).
- **Expected Working Result**: AI proposed changes appear in Diff Viewer with side-by-side comparison.
- **Testing Checklist**: Trigger bullet optimization -> Open AI Changes tab -> Click Accept -> Verify patch applied.
- **Completion Criteria**: Users can accept or reject AI modifications individually or in bulk.
- **Suggested Git Commit**: `feat(diff): build ai bullet point optimizer and visual diff patch review engine`

---

## ATS & Export (Checkpoints 35–38)

### Checkpoint 35 — 10-Tier ATS Resume Scoring Engine
- **Goal**: Implement deterministic 10-category scoring model evaluating resume relevance against target JDs.
- **Features**: Weighted category scoring (Keyword Match, Skill Density, Experience Detail, Formatting, Metrics, etc.).
- **Files/Folders**: `server/services/scoringService.ts`, `src/types/resume.ts`.
- **Dependencies**: Express API.
- **Concepts to Understand**: Heuristic scoring algorithms, weighted multi-factor evaluation.
- **Expected Working Result**: Calculates overall score (0–100) with detailed category breakdown and explanations.
- **Testing Checklist**: Modify resume skills; verify ATS score recalculates dynamically.
- **Completion Criteria**: Transparent score explanations without artificial score inflation.
- **Suggested Git Commit**: `feat(ats): build 10-tier weighted ats resume scoring calculation engine`

### Checkpoint 36 — Keyword Gap Analysis & Resume Health Diagnostic Scanner
- **Goal**: Detect matching keywords, missing role terms, weak action verbs, duplicate skills, and missing dates.
- **Features**: Matching vs missing skill chips, diagnostic issue list (Errors, Warnings, Infos), fix suggestions.
- **Files/Folders**: `src/components/workspace/HealthCheckView.tsx`, `server/services/healthCheckService.ts`.
- **Dependencies**: Express API.
- **Concepts to Understand**: Lexical analysis, resume quality heuristics, static linting.
- **Expected Working Result**: Health check highlights weak verbs like "worked on" with replacement recommendations.
- **Testing Checklist**: Run health check on resume with duplicate skills; verify warning generated.
- **Completion Criteria**: Provides actionable one-click recommendations for every identified diagnostic.
- **Suggested Git Commit**: `feat(audit): implement resume health audit and keyword gap diagnostic scanner`

### Checkpoint 37 — Overleaf-Style LaTeX Code Generation & Synchronization
- **Goal**: Generate clean, standard `pdflatex` compatible LaTeX source code with bidirectional sync.
- **Features**: LaTeX generator escaping special characters (`&`, `%`, `_`), live source editor, `.tex` file export.
- **Files/Folders**: `server/services/latexService.ts`, `src/components/workspace/LatexEditor.tsx`.
- **Dependencies**: Express API.
- **Concepts to Understand**: LaTeX document structure, macro expansion, special character escaping.
- **Expected Working Result**: Visual editor changes recompile into valid LaTeX code in the LaTeX Code tab.
- **Testing Checklist**: Open LaTeX tab -> Click "Copy TeX" -> Verify valid LaTeX document with all sections.
- **Completion Criteria**: LaTeX compiles cleanly on Overleaf without syntax errors or missing packages.
- **Suggested Git Commit**: `feat(latex): build pdflatex compatible source code generator and editor`

### Checkpoint 38 — Production PDF Generation & Pre-Export Link Validation
- **Goal**: Implement pre-export verification and high-resolution ATS PDF download.
- **Features**: Pre-export link validation (checking URL structure), `html2canvas` + `jsPDF` exporter, `.tex` export.
- **Files/Folders**: `src/components/workspace/ExportModal.tsx`, `server/services/linkValidatorService.ts`.
- **Dependencies**: `jspdf`, `html2canvas`, `lucide-react`.
- **Concepts to Understand**: Canvas rendering, PDF page scaling, client-side document compilation.
- **Expected Working Result**: Clicking "Export PDF" validates links and triggers immediate high-resolution PDF download.
- **Testing Checklist**: Click Export PDF -> Run Link Check -> Download PDF -> Verify crisp typography.
- **Completion Criteria**: Exported PDF maintains exact layout, fonts, and link targets without corruption.
- **Suggested Git Commit**: `feat(export): implement pre-export link validator and high-resolution pdf exporter`

---

## Production Quality (Checkpoints 39–40)

### Checkpoint 39 — Testing, Security Boundaries & Error Resilience
- **Goal**: Test all critical application flows, enforce security boundaries, and handle edge cases gracefully.
- **Features**: Try/catch boundary wraps, fallback messages, input sanitization, RLS data protection.
- **Files/Folders**: `src/App.tsx`, `server/routes/api.ts`, `server/index.ts`.
- **Dependencies**: Express error middleware, React Error Boundaries.
- **Concepts to Understand**: Defensive programming, fail-safe fallbacks, secret containment.
- **Expected Working Result**: Application handles network drops, invalid files, and API failures without crashing.
- **Testing Checklist**: Test invalid file upload, broken URL import, and disconnected network scenarios.
- **Completion Criteria**: All failure scenarios display actionable error notifications to the user.
- **Suggested Git Commit**: `test(quality): implement error boundaries, input validation, and security hardening`

### Checkpoint 40 — Final UI Polish, Responsive Verification & Deployment Readiness
- **Goal**: Finalize responsive UI polish, verify clean GitHub standalone folder, and validate deployment readiness.
- **Features**: Mobile layout adaptations, touch-friendly navigation, complete `README.md` and `ANTIGRAVITY_SETUP.md`.
- **Files/Folders**: `README.md`, `ANTIGRAVITY_SETUP.md`, `Resume Intelligence Copilot/`, `full-project/`.
- **Dependencies**: Full project build artifacts.
- **Concepts to Understand**: Production readiness criteria, standalone repository distribution.
- **Expected Working Result**: Clean production build with zero warnings; standalone project ready for public launch.
- **Testing Checklist**: Run `npm run build` and `npm run build:server`; verify standalone directory structure.
- **Completion Criteria**: All 40 checkpoints completed, fully functional, and thoroughly documented.
- **Suggested Git Commit**: `chore(release): complete final ui polish, documentation, and production readiness verification`
