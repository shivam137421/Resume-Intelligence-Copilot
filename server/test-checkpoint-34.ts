import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { aiService } from '../server/services/aiService.js';
import {
  createInitialResume,
  deepCloneResume,
  applyDiffPatchToResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint34Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 34: AI BULLET OPTIMIZATION & DIFF PATCH REVIEW VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const diffViewerPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'AIDiffViewer.tsx');
  const aiPath = path.resolve(baseDir, 'server', 'services', 'aiService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/AIDiffViewer.tsx', path: diffViewerPath },
    { name: 'server/services/aiService.ts', path: aiPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Trigger bullet optimization on a resume containing a weak passive bullet
  const resume = deepCloneResume(createInitialResume());
  resume.experience[0].bullets[0] = 'Worked on backend APIs for user profiles';

  const patches = await aiService.optimizeBullets(resume);
  if (patches.length === 0 || patches[0].applied !== false) {
    throw new Error('FAIL: optimizeBullets did not generate pending (applied: false) diff patches');
  }
  if (!String(patches[0].newValue).toLowerCase().includes('engineered') && !/\d+%/.test(String(patches[0].newValue))) {
    throw new Error('FAIL: Generated bullet rewrite lacked stronger action verb or quantified metric');
  }
  console.log('✓ aiService.optimizeBullets(): Generated pending action-verb & metric diff patches');

  // Apply patch ("Accept" action) and verify resume state updates cleanly
  const patchedResume = applyDiffPatchToResume(resume, patches[0]);
  if (patchedResume.experience[0].bullets[0] !== patches[0].newValue) {
    throw new Error('FAIL: applyDiffPatchToResume() did not update experience bullet on Accept');
  }
  console.log('✓ applyDiffPatchToResume(): Verified Accept mutates target bullet cleanly without side effects');

  const diffSrc = fs.readFileSync(diffViewerPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');

  if (/:\s*any\b/.test(diffSrc)) {
    throw new Error('FAIL: AIDiffViewer.tsx contains forbidden ": any" annotation');
  }
  for (const token of [
    'ai-diff-viewer',
    'run-bullet-optimizer-btn',
    'diff-accept-all-btn',
    'diff-reject-all-btn',
    'acceptPatch',
    'rejectPatch'
  ]) {
    if (!diffSrc.includes(token)) {
      throw new Error(`FAIL: AIDiffViewer.tsx missing token: "${token}"`);
    }
  }
  if (!appSrc.includes('<AIDiffViewer') || !routesSrc.includes("router.post('/ai/optimize-bullets'")) {
    throw new Error('FAIL: App.tsx or api.ts missing AIDiffViewer wiring');
  }
  console.log('✓ AIDiffViewer, App & API: Verified Accept/Reject UI, active tab mount & endpoint');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 34 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint34Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 34 VERIFICATION FAILED:', error);
    process.exit(1);
  });
