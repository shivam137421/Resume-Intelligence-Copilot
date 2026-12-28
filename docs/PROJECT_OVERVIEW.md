# PROJECT_OVERVIEW.md — RESUMESYNC (RESUME INTELLIGENCE COPILOT)

## 1. Product Vision & Concept

**ResumeSync** (Project: *Resume Intelligence Copilot*) is a production-grade, AI-powered career document workspace and resume intelligence platform. The system bridges the gap between Overleaf-grade LaTeX precision, structured visual ATS resume builders, and interactive AI agent copilot assistance.

The platform ingests scattered professional data from multiple sources:
- Previous resumes (PDF, DOCX, Text)
- Screenshots and scanned resume documents (OCR Vision)
- Professional URLs (LinkedIn, Portfolio)
- Coding profiles (GitHub repositories, LeetCode, Codeforces, CodeChef, GeeksforGeeks)
- Job Descriptions (URLs, pasted text, screenshot requirements)

The core product philosophy is **truthfulness, user control, and context awareness**:
1. **User Control**: The user owns and approves all additions, edits, and deletions.
2. **Zero Hallucinations**: The AI never fabricates achievements, companies, dates, or metrics.
3. **Conversational Optimization**: An AI copilot continuously advises, rewrites bullets with strong action verbs and quantifiable metrics, and synchronizes changes across visual forms and LaTeX source code.

---

## 2. High-Level System Architecture

```
                                  +---------------------------------------+
                                  |         ResumeSync Frontend           |
                                  |  (React 19 + TypeScript + Tailwind)   |
                                  +-------------------+-------------------+
                                                      |
                         +----------------------------+----------------------------+
                         |                                                         |
                         v                                                         v
          +------------------------------+                          +------------------------------+
          |      Express Backend API     |                          |     Supabase Cloud Engine    |
          |  (Node.js + TypeScript + AI) |                          | (PostgreSQL + Auth + RLS)    |
          +--------------+---------------+                          +--------------+---------------+
                         |                                                         |
        +----------------+----------------+                        +---------------+---------------+
        |                |                |                        |               |               |
        v                v                v                        v               v               v
  [Gemini AI]   [Profile Scrapers]  [PDF/LaTeX Engine]       [User Profiles]  [Resumes]     [Content Library]
  (Copilot/OCR) (GitHub/LeetCode)  (pdf-parse/mammoth)       (auth.users)    (Versions)    (JD Analyses)
```

---

## 3. Major System Modules

### A. Authentication & Session Module (`src/context/AuthContext.tsx`, Supabase Auth)
- Secure email/password authentication & Google OAuth integration.
- Persistent session storage and graceful offline/guest session fallback.
- User data isolation governed by Supabase Row Level Security (RLS) policies.

### B. Structured Visual Editor (`src/components/workspace/VisualEditor.tsx`)
- Form-driven editing for Contact Info, Professional Summary, Technical Skills categories, Work Experience, Education, Projects, and Certifications.
- Dynamic custom sections (Publications, Hackathons, Awards, Open Source, Coursework, Leadership).
- Reusable item saving to personal Smart Content Library.

### C. Live Document Preview & Multi-Template Engine (`src/components/workspace/ResumePreview.tsx`)
- High-fidelity US Letter / A4 paper canvas rendering.
- 4 built-in ATS-compliant design templates:
  1. **ATS Minimal**: Clean, single-column industry standard.
  2. **Modern Engineering**: Accent highlights with tech stack categorization.
  3. **Executive**: Serif typography tailored for leadership roles.
  4. **One-Page Clean**: High-density format for fresh graduates.
- Dynamic typography customization (Font families, Font sizes, Margins, Primary accent colors).

### D. Overleaf-Style LaTeX Source Editor (`src/components/workspace/LatexEditor.tsx`, `server/services/latexService.ts`)
- Generates clean, standard `pdflatex` compatible `.tex` source code.
- Bidirectional compilation between structured JSON resume state and LaTeX code.
- One-click copy and `.tex` source code export.

### E. AI Resume Copilot & Conversational Workspace (`src/components/workspace/AICopilotChat.tsx`, `server/services/aiService.ts`)
- Context-aware copilot understanding current resume and target job description.
- Direct command execution (*"Add Docker skill"*, *"Shorten summary"*, *"Optimize experience bullets"*).
- Visual Diff & Patch review system allowing users to accept or reject AI edits item-by-item.

### F. Job Description Intelligence & 10-Tier ATS Scoring (`src/components/workspace/JDIntelligenceView.tsx`, `server/services/scoringService.ts`)
- Evaluates 10 weighted categories:
  1. Keyword Match (15%)
  2. Skill Density (15%)
  3. Experience Detail (15%)
  4. Project Evidence (10%)
  5. Layout & Formatting (10%)
  6. ATS Compatibility (10%)
  7. Readability & Length (5%)
  8. Quantifiable Metrics (10%)
  9. Requirement Alignment (10%)
- Identifies matching keywords and missing requirements with actionable recommendations.

### G. Profile Scraping & Import Intelligence (`server/services/profileScraperService.ts`, `src/components/workspace/ProfileImportModal.tsx`)
- Fetches repositories, languages, stars, and topics from GitHub profiles.
- Extracts competitive programming badges and algorithmic problem-solving stats from LeetCode, Codeforces, CodeChef, and GeeksforGeeks.
- Interactive user review modal to approve extracted projects and skills before injection.

### H. Multi-Source Ingestion & OCR Vision Engine (`server/services/parserService.ts`, `server/routes/api.ts`)
- Parses PDF files via `pdf-parse`.
- Parses DOCX files via `mammoth`.
- Extracts resume/JD text from image screenshots (`.png, .jpg, .jpeg, .webp`) using Gemini Vision OCR.

### I. Resume Health Audit Diagnostic Scanner (`src/components/workspace/HealthCheckView.tsx`, `server/services/healthCheckService.ts`)
- Audits resume for weak action verbs, duplicate skills, missing contact details, inconsistent dates, and empty summaries.

### J. Export & Link Validation Engine (`src/components/workspace/ExportModal.tsx`, `server/services/linkValidatorService.ts`)
- Pre-export verification checking all project, profile, and credential URLs.
- High-resolution production PDF rendering via `html2canvas` + `jsPDF`.
- Standalone `.tex` Overleaf download.

---

## 4. Database Schema & Data Isolation Model

The PostgreSQL database is organized into 7 tables with Row Level Security (RLS) enabled on all tables:
1. `profiles`: User account details, avatar, and linked platform usernames.
2. `resumes`: Structured JSONB document fields, styling tokens, and LaTeX source.
3. `resume_versions`: Targeted company/role versions with historical match scores.
4. `content_library`: Personal reusable accomplishments, projects, and roles.
5. `jd_analyses`: Stored target job descriptions and extracted requirement tokens.
6. `job_applications`: Application tracker connecting role, company, version, and match score.
7. `user_settings`: User preferences (default template, AI model, auto-save settings).

---

## 5. Security & Privacy Architecture

- **No Public API Keys**: Server-side secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) are kept strictly on the Node.js backend.
- **Client Anon Key**: `VITE_SUPABASE_ANON_KEY` is restricted by Supabase PostgreSQL Row Level Security (`auth.uid() = user_id`).
- **Data Ownership**: Users retain full authority to review, approve, reject, or purge their data.
