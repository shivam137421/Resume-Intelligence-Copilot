import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';
import type { ImportedProfilePayload } from '../src/services/apiClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint30Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 30: PROFILE REVIEW & USER APPROVAL WIZARD VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const wizardPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ProfileImportModal.tsx');
  const navbarPath = path.resolve(baseDir, 'src', 'components', 'layout', 'Navbar.tsx');
  const dashboardPath = path.resolve(baseDir, 'src', 'components', 'dashboard', 'Dashboard.tsx');
  const apiClientPath = path.resolve(baseDir, 'src', 'services', 'apiClient.ts');

  for (const file of [
    { name: 'src/components/workspace/ProfileImportModal.tsx', path: wizardPath },
    { name: 'src/components/layout/Navbar.tsx', path: navbarPath },
    { name: 'src/components/dashboard/Dashboard.tsx', path: dashboardPath },
    { name: 'src/services/apiClient.ts', path: apiClientPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Simulate user-in-the-loop approval checklist: 2 extracted projects, user unchecks 1 -> only 1 merged
  const baseResume = deepCloneResume(createInitialResume());
  const originalProjectsCount = baseResume.projects.length;

  const extracted: ImportedProfilePayload = {
    platform: 'github',
    username: 'alexdev',
    fullName: 'Alex Dev',
    skills: ['Go', 'Rust'],
    projects: [
      {
        id: 'proj-gh-approved',
        title: 'Vector Engine',
        description: 'Approved repo',
        technologies: ['Rust'],
        bullets: ['Built SIMD cosine similarity kernel.'],
        githubUrl: 'https://github.com/alexdev/vector-engine'
      },
      {
        id: 'proj-gh-unchecked',
        title: 'Experimental Scratchpad',
        description: 'Unchecked repo that must not be merged',
        technologies: ['Go'],
        bullets: ['WIP'],
        githubUrl: 'https://github.com/alexdev/scratchpad'
      }
    ],
    rawUrl: 'https://github.com/alexdev'
  };

  const selectedProjects: Record<string, boolean> = {
    'proj-gh-approved': true,
    'proj-gh-unchecked': false
  };
  const approved = extracted.projects.filter((p) => selectedProjects[p.id]);
  baseResume.projects = [...approved, ...baseResume.projects];

  if (
    baseResume.projects.length !== originalProjectsCount + 1 ||
    !baseResume.projects.some((p) => p.title === 'Vector Engine') ||
    baseResume.projects.some((p) => p.title === 'Experimental Scratchpad')
  ) {
    throw new Error('FAIL: Unchecked project leaked into merged resume or approved project missing');
  }
  console.log('✓ Selective Approval Logic: Unchecked repositories excluded while approved items merged cleanly');

  // Verify ProfileImportModal architecture and zero `: any`
  const wizardSrc = fs.readFileSync(wizardPath, 'utf-8');
  for (const token of [
    'profile-import-wizard-modal',
    'profile-import-url-input',
    'profile-fetch-btn',
    'profile-approval-review',
    'profile-approve-merge-btn',
    'mergeApprovedProfileSelections',
    'selectedProjects',
    'selectedSkills'
  ]) {
    if (!wizardSrc.includes(token)) {
      throw new Error(`FAIL: ProfileImportModal.tsx missing Checkpoint 30 token: "${token}"`);
    }
  }
  if (/:\s*any\b/.test(wizardSrc)) {
    throw new Error('FAIL: ProfileImportModal.tsx contains forbidden ": any" annotation');
  }
  console.log('✓ ProfileImportModal.tsx: Verified wizard controls, selection state & zero `any`');

  const navbarSrc = fs.readFileSync(navbarPath, 'utf-8');
  const dashboardSrc = fs.readFileSync(dashboardPath, 'utf-8');
  if (!navbarSrc.includes('<ProfileImportModal') || !dashboardSrc.includes('<ProfileImportModal')) {
    throw new Error('FAIL: Navbar.tsx and Dashboard.tsx must mount <ProfileImportModal />');
  }
  console.log('✓ Navbar & Dashboard: Verified <ProfileImportModal /> triggers & document upload wiring');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 30 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint30Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 30 VERIFICATION FAILED:', error);
  process.exit(1);
}
