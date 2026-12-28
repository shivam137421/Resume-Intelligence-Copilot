import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { aiService } from '../server/services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint33Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 33: JOB DESCRIPTION INTELLIGENCE & EXTRACTOR VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const jdViewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'JDIntelligenceView.tsx');
  const aiPath = path.resolve(baseDir, 'server', 'services', 'aiService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/JDIntelligenceView.tsx', path: jdViewPath },
    { name: 'server/services/aiService.ts', path: aiPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Test Software Engineer JD extraction
  const sampleJd = `Senior Software Engineer
Required Skills: TypeScript, React, Node.js, PostgreSQL, Docker, Kubernetes, AWS.
Bachelor's degree in Computer Science or equivalent.
- Architect resilient distributed backend APIs serving 10k RPS.
- Collaborate across product teams to deliver high-reliability cloud infrastructure.`;

  const extracted = await aiService.analyzeJd(sampleJd);
  if (
    extracted.seniority !== 'Senior' ||
    !extracted.requiredSkills.includes('TypeScript') ||
    !extracted.keyTerms.includes('Kubernetes') ||
    extracted.responsibilities.length < 2
  ) {
    throw new Error('FAIL: analyzeJd did not accurately extract requiredSkills, seniority, or responsibilities');
  }
  // Ensure skills not in the JD (e.g. "Rust") are not hallucinated into keyTerms
  if (extracted.keyTerms.includes('Rust')) {
    throw new Error('FAIL: analyzeJd hallucinated unmentioned skill "Rust"');
  }
  console.log('✓ aiService.analyzeJd(): Extracted skills, seniority, education & responsibilities truthfully');

  const jdSrc = fs.readFileSync(jdViewPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');

  if (/:\s*any\b/.test(jdSrc)) {
    throw new Error('FAIL: JDIntelligenceView.tsx contains forbidden ": any" type');
  }
  for (const token of ['jd-intelligence-view', 'jd-role-input', 'jd-raw-textarea', 'jd-analyze-btn', 'computeJdSkillGap']) {
    if (!jdSrc.includes(token)) {
      throw new Error(`FAIL: JDIntelligenceView.tsx missing token: "${token}"`);
    }
  }
  if (!appSrc.includes('<JDIntelligenceView') || !routesSrc.includes("router.post('/ai/jd-analyze'")) {
    throw new Error('FAIL: App.tsx or api.ts missing JDIntelligenceView wiring');
  }
  console.log('✓ JDIntelligenceView, App & API: Verified active tab routing and POST /api/ai/jd-analyze');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 33 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint33Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 33 VERIFICATION FAILED:', error);
    process.exit(1);
  });
