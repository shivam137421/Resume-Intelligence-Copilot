import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { healthCheckService } from '../server/services/healthCheckService.js';
import {
  createInitialResume,
  deepCloneResume,
  deduplicateResumeSkills
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint36Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 36: KEYWORD GAP & HEALTH DIAGNOSTIC SCANNER VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const healthViewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'HealthCheckView.tsx');
  const servicePath = path.resolve(baseDir, 'server', 'services', 'healthCheckService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/HealthCheckView.tsx', path: healthViewPath },
    { name: 'server/services/healthCheckService.ts', path: servicePath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Checklist: Duplicate skills + weak verbs + missing dates generate diagnostics & auto-dedupe resolves duplicates
  const buggyResume = deepCloneResume(createInitialResume());
  buggyResume.skills.push({
    id: 'sk-dup',
    category: 'Extra',
    skills: ['TypeScript', 'Docker'],
    enabled: true
  });
  buggyResume.experience[0].bullets.unshift('Worked on internal dashboard components.');
  buggyResume.experience[0].startDate = '';

  const audit = healthCheckService.auditResume(buggyResume);
  const categories = audit.issues.map((i) => i.category);
  if (
    !categories.includes('Duplicate Skills') ||
    !categories.includes('Bullet Quality') ||
    !categories.includes('Dates')
  ) {
    throw new Error(`FAIL: Health check missed expected categories. Found: ${categories.join(', ')}`);
  }
  console.log(
    `✓ HealthCheckService: Detected Duplicate Skills, weak verbs & missing dates (score=${audit.overallHealthScore})`
  );

  // Run one-click deduplicate skills fix
  const deduped = deduplicateResumeSkills(buggyResume);
  const reAudit = healthCheckService.auditResume(deduped);
  if (reAudit.issues.some((i) => i.category === 'Duplicate Skills')) {
    throw new Error('FAIL: deduplicateResumeSkills() failed to eliminate duplicate skills');
  }
  console.log('✓ deduplicateResumeSkills(): Auto-fix resolved Duplicate Skills warning cleanly');

  const viewSrc = fs.readFileSync(healthViewPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (/:\s*any\b/.test(viewSrc)) {
    throw new Error('FAIL: HealthCheckView.tsx contains forbidden ": any" type');
  }
  for (const token of ['health-check-view', 'health-dedupe-skills-btn', 'health-keyword-gap-card', 'health-diagnostics-list']) {
    if (!viewSrc.includes(token)) {
      throw new Error(`FAIL: HealthCheckView.tsx missing token: "${token}"`);
    }
  }
  if (!appSrc.includes('<HealthCheckView') || !routesSrc.includes("router.post('/health-check'")) {
    throw new Error('FAIL: App.tsx or api.ts missing HealthCheckView wiring');
  }
  console.log('✓ Integration: Verified <HealthCheckView /> in App.tsx and POST /api/health-check');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 36 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint36Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 36 VERIFICATION FAILED:', error);
  process.exit(1);
}
