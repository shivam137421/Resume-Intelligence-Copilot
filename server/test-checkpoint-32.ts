import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { aiService } from '../server/services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint32Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 32: FLOATING CAREER & ATS HELP ADVISOR VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const floatPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'FloatingAssistant.tsx');
  const aiPath = path.resolve(baseDir, 'server', 'services', 'aiService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/FloatingAssistant.tsx', path: floatPath },
    { name: 'server/services/aiService.ts', path: aiPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  const atsAnswer = await aiService.processFloatingAssistantMessage('What is ATS?');
  const scoreAnswer = await aiService.processFloatingAssistantMessage('Score breakdown?');
  if (!atsAnswer.toLowerCase().includes('applicant tracking') || !scoreAnswer.toLowerCase().includes('score')) {
    throw new Error('FAIL: Floating advisor returned unexpected FAQ answers');
  }
  console.log('✓ processFloatingAssistantMessage(): Returned concise ATS & Score FAQ explanations');

  const floatSrc = fs.readFileSync(floatPath, 'utf-8');
  if (floatSrc.includes('setResume') || /:\s*any\b/.test(floatSrc)) {
    throw new Error('FAIL: FloatingAssistant.tsx must be read-only (no setResume) and free of `any`');
  }
  for (const token of ['floating-assistant-bubble', 'floating-assistant-panel', 'What is ATS?', 'Score breakdown?']) {
    if (!floatSrc.includes(token)) {
      throw new Error(`FAIL: FloatingAssistant.tsx missing token: "${token}"`);
    }
  }
  console.log('✓ FloatingAssistant.tsx: Verified non-mutating FAQ bubble & preset question chips');

  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (!appSrc.includes('<FloatingAssistant') || !routesSrc.includes("router.post('/ai/faq'")) {
    throw new Error('FAIL: App.tsx or api.ts missing FloatingAssistant wiring');
  }
  console.log('✓ Integration: Verified <FloatingAssistant /> in App.tsx and POST /api/ai/faq');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 32 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint32Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 32 VERIFICATION FAILED:', error);
    process.exit(1);
  });
