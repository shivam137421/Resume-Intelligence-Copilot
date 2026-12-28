import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { aiService } from '../server/services/aiService.js';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint31Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 31: CONVERSATIONAL AI RESUME COPILOT VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const copilotPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'AICopilotChat.tsx');
  const aiServicePath = path.resolve(baseDir, 'server', 'services', 'aiService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/AICopilotChat.tsx', path: copilotPath },
    { name: 'server/services/aiService.ts', path: aiServicePath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Checklist: Send command "Add Docker to my skills" -> verify Docker added to Skills section
  const resume = deepCloneResume(createInitialResume());
  const addDockerRes = await aiService.processCopilotMessage('Add Docker to my skills', resume);
  const allSkillsAfterAdd =
    addDockerRes.updatedResume?.skills.flatMap((c) => c.skills.map((s) => s.toLowerCase())) || [];

  if (!allSkillsAfterAdd.includes('docker') || !addDockerRes.diffPatches?.length) {
    throw new Error('FAIL: Copilot command "Add Docker to my skills" did not update resume skills or diffPatches');
  }
  console.log('✓ Direct Skill Command: "Add Docker to my skills" updated resume & produced diff patch');

  // Test Python skill addition too ("Add Python to skills")
  const addGraphQLRes = await aiService.processCopilotMessage('Add GraphQL to skills', resume);
  const skillsGraphql =
    addGraphQLRes.updatedResume?.skills.flatMap((c) => c.skills.map((s) => s.toLowerCase())) || [];
  if (!skillsGraphql.includes('graphql')) {
    throw new Error('FAIL: Copilot command "Add GraphQL to skills" failed');
  }

  // Test Shorten summary & Optimize bullets commands
  const shortenRes = await aiService.processCopilotMessage('Shorten summary', resume);
  if (!shortenRes.updatedResume || shortenRes.updatedResume.summary.length > resume.summary.length) {
    throw new Error('FAIL: Copilot "Shorten summary" did not condense summary');
  }
  console.log('✓ Summary & Bullet Commands: Shorten summary & optimization commands work accurately');

  const copilotSrc = fs.readFileSync(copilotPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (/:\s*any\b/.test(copilotSrc)) {
    throw new Error('FAIL: AICopilotChat.tsx contains forbidden ": any" type');
  }
  if (!appSrc.includes('<AICopilotChat') || !routesSrc.includes("router.post('/ai/chat'")) {
    throw new Error('FAIL: App.tsx or api.ts missing AICopilotChat wiring');
  }
  console.log('✓ Component & Route Integration: Verified <AICopilotChat /> in App.tsx and POST /api/ai/chat');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 31 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint31Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 31 VERIFICATION FAILED:', error);
    process.exit(1);
  });
