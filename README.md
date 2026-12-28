# Resume Intelligence Copilot (ResumeSync)

An intelligent, AI-powered conversational resume builder, Overleaf-grade LaTeX editor, and career intelligence platform consolidated into a single standalone full-stack repository.

---

## Workspace Modules (8 Tabs + Floating Advisor)

1. **Dashboard**: Real-time ATS KPI cards, version controls, resume switcher, document upload (`PDF`, `DOCX`, `TXT`, images), and one-click profile import.
2. **Visual Editor**: Section ordering & custom sections, 20-step Undo/Redo history, contact & social links validator, summary word stats, categorized skill chips, chronological timeline editor, and Content Library quick-save.
3. **LaTeX Code**: Synchronized `pdflatex` 2e editor with character escaping, `.tex` download, clipboard copy, and Copilot assistance.
4. **Live Preview**: True-to-scale US Letter & A4 paper canvas with page-overflow indicator, print media CSS, 4 ATS templates (`ATS Minimal`, `Modern Engineering`, `Executive`, `One-Page Clean`), and typography/color/margin controls.
5. **JD Intelligence**: Job description skill/seniority/responsibility extractor with truthful candidate match gaps and application history tracking.
6. **AI Changes**: Bullet optimizer (`work` / `projects`) and side-by-side Diff Patch Viewer (`Accept` / `Reject` / `Accept All`).
7. **Health Check**: Automated diagnostic scanner detecting duplicate skills (with 1-click deduplication), passive verbs, missing dates, link formatting issues, and summary length.
8. **Content Library**: Reusable career snippets, work roles, projects, and certifications with search/filter and clean clone insertion.

---

## Project Directory Layout

```text
Resume Intelligence Copilot/
├── src/                         # React 19 + TypeScript + Tailwind CSS frontend
│   ├── components/              # Auth, Dashboard, Layout, Profile, Resume & Workspace views
│   ├── context/                 # AuthContext (Supabase) & ResumeContext (State, History & Sync)
│   ├── services/                # apiClient (/api proxy) & supabaseClient (Offline fallback)
│   ├── types/                   # Strongly typed ResumeData & Intelligence interfaces
│   └── utils/                   # Default resume factories, LaTeX & scoring utilities
├── server/                      # Express API, document parsers, scrapers, AI & test suites
│   ├── routes/api.ts            # REST endpoints (/api/extract, /api/profile/import, /api/ai/*)
│   └── services/                # parserService, aiService, profileScraperService, scoring, etc.
├── supabase/schema.sql          # PostgreSQL 7-table schema, signup trigger & RLS policies
├── docs/                        # Consolidated specs, architecture blueprint & checkpoint logs
├── .env.example                 # Safe environment variable template
├── ANTIGRAVITY_SETUP.md         # Step-by-step cloud DB, OAuth, Gemini AI & deploy setup
└── SETUP_AND_CREDENTIALS_REPORT.md  # Audit of configured vs missing credentials & external setup
```

---

## Tech Stack

- **Frontend**: React 19, TypeScript 5, Vite 6, Tailwind CSS, Lucide Icons, `jspdf`, `html2canvas`
- **Backend API**: Node.js, Express, TypeScript (`tsx`), `multer`, `pdf-parse`, `mammoth`
- **AI Engine**: `@google/generative-ai` (`GEMINI_API_KEY` optional — deterministic offline heuristic engine runs automatically without an API key)
- **Database & Auth**: Supabase PostgreSQL (`supabase/schema.sql` with 7 RLS-protected tables) + LocalStorage offline fallback

---

## Quick Start & Production Commands

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional offline fallback works without keys)
cp .env.example .env

# 3. Run development servers (Client :5173 + API :3001)
npm run dev

# 4. Build client & server bundles for production
npm run build
npm run build:server

# 5. Start production Express server
npm start
```

---

## Backend API Endpoints

- `GET /health`, `GET /api/status`, `GET /api/config-status`
- `POST /api/extract` (PDF, DOCX, TXT, PNG/JPG/WebP OCR)
- `POST /api/profile/import` (GitHub, LeetCode, Codeforces, CodeChef, GeeksforGeeks)
- `POST /api/ai/chat`, `POST /api/ai/faq`, `POST /api/ai/jd-analyze`, `POST /api/ai/optimize-bullets`, `POST /api/ai/score`
- `POST /api/health-check`, `POST /api/compile-latex`, `POST /api/validate-links`

---

## Documentation & Verification

- [SETUP_AND_CREDENTIALS_REPORT.md](./SETUP_AND_CREDENTIALS_REPORT.md): Complete credential, database, OAuth, and external integration status report.
- [ANTIGRAVITY_SETUP.md](./ANTIGRAVITY_SETUP.md): Detailed setup instructions for Supabase, Google OAuth, Gemini API, and cloud hosting.
- [docs/PROJECT_OVERVIEW.md](./docs/PROJECT_OVERVIEW.md): System architecture and module responsibilities.
- [docs/CHECKPOINTS.md](./docs/CHECKPOINTS.md) & [docs/CHECKPOINT_PROGRESS.md](./docs/CHECKPOINT_PROGRESS.md): Full 40-checkpoint engineering history.
- Test scripts: `npm run test:db` through `npm run test:release` (`server/test-checkpoint-07.ts` .. `test-checkpoint-40.ts`).
