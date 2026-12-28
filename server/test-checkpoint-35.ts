import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { scoringService } from '../server/services/scoringService.js';
import {
  createInitialResume,
  deepCloneResume,
  computeLocalATSScore
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint35Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 35: 10-TIER ATS RESUME SCORING ENGINE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const scoringPath = path.resolve(baseDir, 'server', 'services', 'scoringService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const contextPath = path.resolve(baseDir, 'src', 'context', 'ResumeContext.tsx');

  for (const file of [
    { name: 'server/services/scoringService.ts', path: scoringPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/context/ResumeContext.tsx', path: contextPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Checklist: Modify resume skills & compare dynamic score changes against target JD
  const targetJd = 'Senior Backend Engineer needing TypeScript, React, Node.js, PostgreSQL, Docker, Kubernetes, Rust, Terraform.';
  const sparseResume = deepCloneResume(createInitialResume());
  sparseResume.skills = [{ id: 'sk-1', category: 'Core', skills: ['JavaScript'], enabled: true }];
  sparseResume.experience = [];
  sparseResume.projects = [];

  const richResume = deepCloneResume(createInitialResume());
  richResume.skills[0].skills.push('Kubernetes', 'Rust', 'Terraform');

  const sparseScore = scoringService.calculateScore(sparseResume, targetJd);
  const richScore = scoringService.calculateScore(richResume, targetJd);

  if (sparseScore.overallScore >= richScore.overallScore) {
    throw new Error(
      `FAIL: Expected rich resume score (${richScore.overallScore}) > sparse resume score (${sparseScore.overallScore})`
    );
  }
  if (Object.keys(richScore.categories).length !== 9) {
    throw new Error('FAIL: Expected all 9 weighted breakdown categories plus overallScore');
  }
  if (richScore.overallScore < 0 || richScore.overallScore > 100) {
    throw new Error('FAIL: overallScore out of [0, 100] bounds');
  }
  console.log(
    `✓ ScoringService: Transparent dynamic scoring verified (sparse=${sparseScore.overallScore}, rich=${richScore.overallScore})`
  );

  // Verify client offline scoring mirror works deterministically
  const localScore = computeLocalATSScore(richResume, targetJd);
  if (localScore.overallScore <= 0 || !localScore.matchingSkills.includes('kubernetes')) {
    throw new Error('FAIL: computeLocalATSScore did not score added JD skills accurately');
  }
  console.log('✓ computeLocalATSScore(): Instant client-side scoring recalculates on skill modifications');

  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (!routesSrc.includes("router.post('/ai/score'")) {
    throw new Error('FAIL: server/routes/api.ts missing POST /ai/score endpoint');
  }
  console.log('✓ API Route: Verified POST /api/ai/score');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 35 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint35Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 35 VERIFICATION FAILED:', error);
  process.exit(1);
}
