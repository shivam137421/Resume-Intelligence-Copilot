import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint40Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 40: FINAL UI POLISH & DEPLOYMENT READINESS VERIFICATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  const requiredFiles = [
    '.env.example',
    '.gitignore',
    'package.json',
    'tsconfig.json',
    'tsconfig.server.json',
    'vite.config.ts',
    'tailwind.config.js',
    'README.md',
    'ANTIGRAVITY_SETUP.md',
    'supabase/schema.sql',
    'server/index.ts',
    'server/routes/api.ts',
    'server/services/aiService.ts',
    'server/services/parserService.ts',
    'server/services/profileScraperService.ts',
    'server/services/scoringService.ts',
    'server/services/healthCheckService.ts',
    'server/services/latexService.ts',
    'server/services/linkValidatorService.ts',
    'src/App.tsx',
    'src/index.css',
    'src/services/apiClient.ts',
    'src/services/supabaseClient.ts',
    'src/context/AuthContext.tsx',
    'src/context/ResumeContext.tsx',
    'src/types/resume.ts',
    'src/utils/defaultResume.ts',
    'src/components/auth/AuthModal.tsx',
    'src/components/dashboard/Dashboard.tsx',
    'src/components/layout/Navbar.tsx',
    'src/components/profile/ProfileSettingsModal.tsx',
    'src/components/resume/NewResumeModal.tsx',
    'src/components/workspace/VisualEditor.tsx',
    'src/components/workspace/ResumePreview.tsx',
    'src/components/workspace/ContentLibraryView.tsx',
    'src/components/workspace/ProfileImportModal.tsx',
    'src/components/workspace/AICopilotChat.tsx',
    'src/components/workspace/FloatingAssistant.tsx',
    'src/components/workspace/JDIntelligenceView.tsx',
    'src/components/workspace/AIDiffViewer.tsx',
    'src/components/workspace/HealthCheckView.tsx',
    'src/components/workspace/LatexEditor.tsx',
    'src/components/workspace/ExportModal.tsx'
  ];

  for (const rel of requiredFiles) {
    const abs = path.resolve(baseDir, rel);
    if (!fs.existsSync(abs)) {
      throw new Error(`FAIL: Missing required standalone project file: ${rel}`);
    }
  }
  console.log(`✓ Standalone Completeness: Verified all ${requiredFiles.length} core architecture files`);

  // Verify zero `: any` inside core types & workspace components
  const strictPaths = [
    'src/types/resume.ts',
    'src/components/workspace/ContentLibraryView.tsx',
    'src/components/workspace/ProfileImportModal.tsx',
    'src/components/workspace/AICopilotChat.tsx',
    'src/components/workspace/FloatingAssistant.tsx',
    'src/components/workspace/JDIntelligenceView.tsx',
    'src/components/workspace/AIDiffViewer.tsx',
    'src/components/workspace/HealthCheckView.tsx',
    'src/components/workspace/LatexEditor.tsx',
    'src/components/workspace/ExportModal.tsx'
  ];
  for (const rel of strictPaths) {
    const src = fs.readFileSync(path.resolve(baseDir, rel), 'utf-8');
    if (/:\s*any\b/.test(src)) {
      throw new Error(`FAIL: Forbidden ": any" found in ${rel}`);
    }
  }
  console.log('✓ Strict TypeScript Hygiene: Zero `: any` annotations across domain types & workspace modules');

  // Verify responsive UI controls & complete documentation
  const navbarSrc = fs.readFileSync(path.resolve(baseDir, 'src/components/layout/Navbar.tsx'), 'utf-8');
  if (!navbarSrc.includes('touch-manipulation') || !navbarSrc.includes('overflow-x-auto')) {
    throw new Error('FAIL: Navbar.tsx missing responsive touch-friendly navigation classes');
  }
  const readmeSrc = fs.readFileSync(path.resolve(baseDir, 'README.md'), 'utf-8');
  const setupSrc = fs.readFileSync(path.resolve(baseDir, 'ANTIGRAVITY_SETUP.md'), 'utf-8');
  if (!readmeSrc.includes('npm run build:server') || !setupSrc.includes('Row Level Security')) {
    throw new Error('FAIL: README.md or ANTIGRAVITY_SETUP.md incomplete for deployment');
  }
  const gitignoreSrc = fs.readFileSync(path.resolve(baseDir, '.gitignore'), 'utf-8');
  if (!gitignoreSrc.includes('.env')) {
    throw new Error('FAIL: .gitignore must ignore .env secrets');
  }
  console.log('✓ Deployment & Docs Readiness: Verified responsive Navbar, README, ANTIGRAVITY_SETUP & .gitignore');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 40 FINAL RELEASE VERIFICATIONS PASSED!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint40Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 40 VERIFICATION FAILED:', error);
  process.exit(1);
}
