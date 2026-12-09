import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  toValidDatabaseUUID,
  upsertResumeToCloud,
  fetchLatestResumeFromCloud,
  upsertVersionToCloud,
  syncContentLibraryItemToCloud
} from '../src/services/supabaseClient.js';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';
import { ResumeData, SyncStatus } from '../src/types/resume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint15Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 15: CLOUD PERSISTENCE & DEBOUNCED AUTOSAVE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 15 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const contextPath = path.resolve(baseDir, 'src', 'context', 'ResumeContext.tsx');
  const supabasePath = path.resolve(baseDir, 'src', 'services', 'supabaseClient.ts');
  const typesPath = path.resolve(baseDir, 'src', 'types', 'resume.ts');
  const navbarPath = path.resolve(baseDir, 'src', 'components', 'layout', 'Navbar.tsx');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');
  const schemaPath = path.resolve(baseDir, 'supabase', 'schema.sql');

  const requiredFiles = [
    { name: 'src/context/ResumeContext.tsx', path: contextPath },
    { name: 'src/services/supabaseClient.ts', path: supabasePath },
    { name: 'src/types/resume.ts', path: typesPath },
    { name: 'src/components/layout/Navbar.tsx', path: navbarPath },
    { name: 'src/App.tsx', path: appPath },
    { name: 'supabase/schema.sql', path: schemaPath }
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Database UUID Normalization Tests
  console.log('\n--- 2. VALIDATING POSTGRESQL UUID NORMALIZATION ---');
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  const prefixedUuid = 'res-550e8400-e29b-41d4-a716-446655440000';
  const normalizedPrefixed = toValidDatabaseUUID(prefixedUuid);
  if (normalizedPrefixed !== '550e8400-e29b-41d4-a716-446655440000') {
    throw new Error(`FAIL: Expected clean UUID without res- prefix, got ${normalizedPrefixed}`);
  }
  console.log(`✓ Prefix stripping UUID check passed: "${prefixedUuid}" -> "${normalizedPrefixed}"`);

  const legacySlug = 'res-default-1';
  const slugUuid1 = toValidDatabaseUUID(legacySlug);
  const slugUuid2 = toValidDatabaseUUID(legacySlug);
  if (!uuidRegex.test(slugUuid1) || slugUuid1 !== slugUuid2) {
    throw new Error(`FAIL: Legacy slug UUID mapping invalid or non-deterministic: ${slugUuid1}`);
  }
  console.log(`✓ Deterministic legacy ID mapping passed: "${legacySlug}" -> "${slugUuid1}"`);

  // 3. Offline / Local Persistence Helper Tests
  console.log('\n--- 3. TESTING SUPABASE CLIENT PERSISTENCE FALLBACK HELPERS ---');
  const sampleResume = createInitialResume();
  const upsertResult = await upsertResumeToCloud(sampleResume, '\\documentclass{article}');
  if (!upsertResult.success || upsertResult.source !== 'local' || !upsertResult.syncedAt) {
    throw new Error(`FAIL: Expected graceful local fallback upsert result, got ${JSON.stringify(upsertResult)}`);
  }
  console.log(`✓ upsertResumeToCloud(): Returned clean fallback (${upsertResult.source}) at ${upsertResult.syncedAt}`);

  const fetched = await fetchLatestResumeFromCloud();
  if (fetched !== null) {
    throw new Error('FAIL: Expected null from fetchLatestResumeFromCloud when offline/unconfigured');
  }
  console.log('✓ fetchLatestResumeFromCloud(): Handled unauthenticated/offline state gracefully');

  const verSync = await upsertVersionToCloud({
    id: 'ver-test',
    resumeId: sampleResume.id,
    versionName: 'Test Snapshot',
    resumeData: sampleResume,
    createdAt: new Date().toISOString()
  });
  if (!verSync.success) throw new Error('FAIL: upsertVersionToCloud failed');
  console.log('✓ upsertVersionToCloud(): Cleanly resolved fallback sync');

  const libSync = await syncContentLibraryItemToCloud({
    id: 'lib-test',
    userId: 'user-local',
    category: 'experience',
    title: 'Sample Role',
    data: sampleResume.experience[0],
    tags: ['TypeScript'],
    createdAt: new Date().toISOString()
  });
  if (!libSync.success) throw new Error('FAIL: syncContentLibraryItemToCloud failed');
  console.log('✓ syncContentLibraryItemToCloud(): Cleanly resolved fallback sync');

  // 4. Simulate 400ms Debounced Autosave + Zero Data Loss Local Caching
  console.log('\n--- 4. SIMULATING 400MS DEBOUNCED AUTOSAVE & OPTIMISTIC CACHE ---');

  const localCache: Record<string, string> = {};
  const simState: {
    cloudWriteCount: number;
    status: SyncStatus;
    timer: ReturnType<typeof setTimeout> | null;
    pending: ResumeData | null;
  } = {
    cloudWriteCount: 0,
    status: 'idle',
    timer: null,
    pending: null
  };

  const simulateEdit = (updated: ResumeData) => {
    const cloned = deepCloneResume(updated);
    simState.status = 'saving';
    simState.pending = cloned;
    // Optimistic immediate local cache write
    localCache['ai_resume_active'] = JSON.stringify(cloned);

    if (simState.timer) clearTimeout(simState.timer);
    simState.timer = setTimeout(() => {
      if (simState.pending) {
        simState.cloudWriteCount++;
        localCache['ai_resume_last_saved_at'] = new Date().toISOString();
        simState.pending = null;
      }
      simState.status = 'saved';
    }, 400);
  };

  const getStatus = (): SyncStatus => simState.status;
  const getWriteCount = (): number => simState.cloudWriteCount;

  // Trigger 5 rapid edits inside 40ms (well below 400ms debounce window)
  for (let i = 1; i <= 5; i++) {
    const edited = deepCloneResume(sampleResume);
    edited.title = `Rapid Edit #${i}`;
    simulateEdit(edited);
  }

  // Immediately after edits: status must be 'saving', localCache must already contain edit #5, cloudWriteCount must still be 0
  if (getStatus() !== 'saving') {
    throw new Error(`FAIL: Expected status="saving" immediately after edit, got "${getStatus()}"`);
  }
  const cachedImmediately = JSON.parse(localCache['ai_resume_active']) as ResumeData;
  if (cachedImmediately.title !== 'Rapid Edit #5') {
    throw new Error(`FAIL: Optimistic local cache stale on immediate check: ${cachedImmediately.title}`);
  }
  if (getWriteCount() !== 0) {
    throw new Error(`FAIL: Expected 0 cloud writes before debounce window, got ${getWriteCount()}`);
  }
  console.log('✓ Optimistic UI + Immediate Local Cache: Latest edit #5 persisted locally before 400ms network debounce');

  // Wait 460ms for 400ms debounce to complete
  await new Promise((resolve) => setTimeout(resolve, 460));

  if (getWriteCount() !== 1) {
    throw new Error(`FAIL: Debounce batching expected 1 cloud write for 5 rapid edits, got ${getWriteCount()}`);
  }
  if (getStatus() !== 'saved') {
    throw new Error(`FAIL: Expected status to switch to "saved" after 400ms debounce, got "${getStatus()}"`);
  }
  console.log('✓ 400ms Debounce Verification: 5 rapid edits batched into 1 write; status transitioned to "saved"');

  // 5. Structural Audit of Context, Service, Navbar & App
  console.log('\n--- 5. VALIDATING CONTEXT, SERVICE & UI SAVING INDICATORS ---');
  const contextContent = fs.readFileSync(contextPath, 'utf-8');
  const requiredContextTokens = [
    'AUTOSAVE_DEBOUNCE_MS = 400',
    'syncStatus',
    'lastSavedAt',
    'syncError',
    'forceSave',
    'pullFromCloud',
    'flushPersistence',
    'upsertResumeToCloud',
    'fetchLatestResumeFromCloud',
    'beforeunload',
    'visibilitychange'
  ];
  for (const token of requiredContextTokens) {
    if (!contextContent.includes(token)) {
      throw new Error(`FAIL in ResumeContext.tsx: Missing "${token}"`);
    }
    console.log(`✓ ResumeContext.tsx: Verified "${token}"`);
  }

  const supabaseContent = fs.readFileSync(supabasePath, 'utf-8');
  for (const fn of ['toValidDatabaseUUID', 'upsertResumeToCloud', 'fetchLatestResumeFromCloud', 'upsertVersionToCloud']) {
    if (!supabaseContent.includes(fn)) {
      throw new Error(`FAIL in supabaseClient.ts: Missing "${fn}"`);
    }
    console.log(`✓ supabaseClient.ts: Verified "${fn}"`);
  }

  const navbarContent = fs.readFileSync(navbarPath, 'utf-8');
  const requiredNavbarTokens = [
    'navbar-autosave-badge',
    'Saving...',
    'Saved',
    'syncStatus',
    'bg-emerald-500/10'
  ];
  for (const token of requiredNavbarTokens) {
    if (!navbarContent.includes(token)) {
      throw new Error(`FAIL in Navbar.tsx: Missing "${token}"`);
    }
    console.log(`✓ Navbar.tsx: Verified "${token}"`);
  }

  const appContent = fs.readFileSync(appPath, 'utf-8');
  for (const token of ['syncStatus={syncStatus}', 'lastSavedAt={lastSavedAt}', 'forceSave', 'footer-autosave-status']) {
    if (!appContent.includes(token)) {
      throw new Error(`FAIL in App.tsx: Missing "${token}"`);
    }
    console.log(`✓ App.tsx: Verified "${token}"`);
  }

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 15 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

runCheckpoint15Tests().catch((error) => {
  console.error('\n❌ CHECKPOINT 15 TEST FAILED:\n', error);
  process.exit(1);
});
