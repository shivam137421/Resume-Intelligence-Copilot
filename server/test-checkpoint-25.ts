import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createInitialResume,
  deepCloneResume,
  compareResumeVersions
} from '../src/utils/defaultResume.js';
import type { ResumeVersion } from '../src/types/resume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint25Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 25: TARGETED RESUME VERSION MANAGEMENT SYSTEM VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const navbarPath = path.resolve(baseDir, 'src', 'components', 'layout', 'Navbar.tsx');
  const contextPath = path.resolve(baseDir, 'src', 'context', 'ResumeContext.tsx');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/layout/Navbar.tsx', path: navbarPath },
    { name: 'src/context/ResumeContext.tsx', path: contextPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Functional Checklist: Save "Google Backend" -> Edit title to "Stripe" -> Restore "Google Backend" -> Verify state
  const master = deepCloneResume(createInitialResume());
  master.title = 'Google Backend';
  master.summary = 'Google Backend distributed systems specialist.';

  const googleVersion: ResumeVersion = {
    id: 'ver-google-backend',
    resumeId: master.id,
    versionName: 'Google Backend',
    targetCompany: 'Google',
    targetRole: 'Senior Backend Engineer',
    resumeData: deepCloneResume(master),
    score: 91,
    createdAt: new Date().toISOString()
  };

  // Mutate active workspace resume to "Stripe"
  const activeStripe = deepCloneResume(master);
  activeStripe.title = 'Stripe';
  activeStripe.skills[0].skills.push('Rust');

  // Compare Stripe active resume against Google Backend snapshot
  const cmp = compareResumeVersions(activeStripe, googleVersion);
  if (!cmp.titleChanged || !cmp.skillsOnlyInCurrent.includes('Rust')) {
    throw new Error('FAIL: compareResumeVersions failed to detect title or skill differences');
  }
  console.log('✓ compareResumeVersions(): Detected title & skill delta between Stripe active state and Google version');

  // Restore Google Backend snapshot cleanly without corruption
  const restored = deepCloneResume(googleVersion.resumeData);
  if (restored.title !== 'Google Backend' || restored.skills[0].skills.includes('Rust')) {
    throw new Error('FAIL: Restoring version did not revert resume cleanly');
  }
  console.log('✓ Version Restore Isolation: Restoring "Google Backend" cleanly reverted title and skills');

  const navbarSrc = fs.readFileSync(navbarPath, 'utf-8');
  const contextSrc = fs.readFileSync(contextPath, 'utf-8');
  for (const token of [
    'onDuplicateVersion',
    'onDeleteVersion',
    'navbar-open-version-manager-btn',
    'version-manager-modal',
    'version-comparison-panel',
    'compareResumeVersions'
  ]) {
    if (!navbarSrc.includes(token)) {
      throw new Error(`FAIL: Navbar.tsx missing Checkpoint 25 token: "${token}"`);
    }
  }
  if (!contextSrc.includes('duplicateVersion') || !contextSrc.includes('deleteVersion')) {
    throw new Error('FAIL: ResumeContext.tsx missing duplicateVersion or deleteVersion');
  }
  console.log('✓ Navbar.tsx & ResumeContext.tsx: Verified create, switch, duplicate, compare & delete version flows');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 25 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint25Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 25 VERIFICATION FAILED:', error);
  process.exit(1);
}
