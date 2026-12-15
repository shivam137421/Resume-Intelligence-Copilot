import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  MAX_HISTORY_SIZE,
  HistoryStackState,
  pushHistorySnapshot,
  stepHistoryBack,
  stepHistoryForward,
  createInitialResume,
  deepCloneResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint16Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 16: VISUAL EDITOR FOUNDATION & UNDO/REDO ENGINE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 16 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const contextPath = path.resolve(baseDir, 'src', 'context', 'ResumeContext.tsx');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/context/ResumeContext.tsx', path: contextPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Validate Bounded 20-Step Command Pattern History Stack
  console.log('\n--- 2. TESTING 20-STEP GRANULAR UNDO/REDO HISTORY ENGINE ---');
  if (MAX_HISTORY_SIZE !== 20) {
    throw new Error(`FAIL: Expected MAX_HISTORY_SIZE === 20, got ${MAX_HISTORY_SIZE}`);
  }
  console.log(`✓ MAX_HISTORY_SIZE verified: ${MAX_HISTORY_SIZE}`);

  const initial = createInitialResume();
  let stack: HistoryStackState = {
    snapshots: [deepCloneResume(initial)],
    pointer: 0
  };

  // Test A: Modify text -> Click Undo -> Verify previous value restored
  const edit1 = deepCloneResume(initial);
  edit1.summary = 'Updated summary version 1';
  stack = pushHistorySnapshot(stack, edit1);

  if (stack.pointer !== 1 || stack.snapshots[stack.pointer].summary !== 'Updated summary version 1') {
    throw new Error('FAIL: pushHistorySnapshot did not advance pointer to edit1');
  }

  stack = stepHistoryBack(stack);
  if (stack.pointer !== 0 || stack.snapshots[stack.pointer].summary !== initial.summary) {
    throw new Error('FAIL: stepHistoryBack (Undo) did not restore original summary');
  }
  console.log('✓ Undo test passed: Modified summary reverted cleanly to previous snapshot');

  // Test B: Click Redo -> Verify forward value restored
  stack = stepHistoryForward(stack);
  if (stack.pointer !== 1 || stack.snapshots[stack.pointer].summary !== 'Updated summary version 1') {
    throw new Error('FAIL: stepHistoryForward (Redo) did not restore modified summary');
  }
  console.log('✓ Redo test passed: Forward step restored modified summary');

  // Test C: Editing after Undo discards stale redo branch
  stack = stepHistoryBack(stack); // back to 0
  const branchEdit = deepCloneResume(initial);
  branchEdit.title = 'Branched Resume Title';
  stack = pushHistorySnapshot(stack, branchEdit);
  if (stack.snapshots.length !== 2 || stack.snapshots[1].title !== 'Branched Resume Title') {
    throw new Error('FAIL: Editing after undo did not discard stale redo branch');
  }
  console.log('✓ Branch truncation passed: New edit after undo cleanly overwrote future redo branch');

  // Test D: Push 25 sequential granular edits -> verify bounded cap of 20 changes (21 snapshots total)
  let cappedStack: HistoryStackState = {
    snapshots: [deepCloneResume(initial)],
    pointer: 0
  };

  for (let i = 1; i <= 25; i++) {
    const next = deepCloneResume(cappedStack.snapshots[cappedStack.pointer]);
    next.header.fullName = `Candidate v${i}`;
    cappedStack = pushHistorySnapshot(cappedStack, next, MAX_HISTORY_SIZE);
  }

  if (cappedStack.snapshots.length !== MAX_HISTORY_SIZE + 1) {
    throw new Error(
      `FAIL: History stack expected ${MAX_HISTORY_SIZE + 1} snapshots (baseline + 20 changes), got ${cappedStack.snapshots.length}`
    );
  }
  if (cappedStack.pointer !== MAX_HISTORY_SIZE) {
    throw new Error(`FAIL: History pointer expected ${MAX_HISTORY_SIZE}, got ${cappedStack.pointer}`);
  }
  if (cappedStack.snapshots[0].header.fullName !== 'Candidate v5') {
    throw new Error(
      `FAIL: Expected oldest retained snapshot to be "Candidate v5", got "${cappedStack.snapshots[0].header.fullName}"`
    );
  }
  if (cappedStack.snapshots[cappedStack.pointer].header.fullName !== 'Candidate v25') {
    throw new Error(
      `FAIL: Expected latest snapshot to be "Candidate v25", got "${cappedStack.snapshots[cappedStack.pointer].header.fullName}"`
    );
  }
  console.log('✓ 20-step cap verified: 25 rapid edits safely retained last 20 granular transitions (v5 -> v25)');

  // Step back 20 times and clamp at 0
  for (let step = 0; step < 25; step++) {
    cappedStack = stepHistoryBack(cappedStack);
  }
  if (cappedStack.pointer !== 0 || cappedStack.snapshots[0].header.fullName !== 'Candidate v5') {
    throw new Error('FAIL: Stepping back 20+ times did not clamp cleanly at pointer=0');
  }
  console.log('✓ Multi-step Undo verified: 20 sequential undos returned safely to pointer 0 (clamped)');

  // Step forward 20 times and clamp at 20
  for (let step = 0; step < 25; step++) {
    cappedStack = stepHistoryForward(cappedStack);
  }
  if (
    cappedStack.pointer !== MAX_HISTORY_SIZE ||
    cappedStack.snapshots[MAX_HISTORY_SIZE].header.fullName !== 'Candidate v25'
  ) {
    throw new Error('FAIL: Stepping forward 20+ times did not restore pointer=20 (Candidate v25)');
  }
  console.log('✓ Multi-step Redo verified: 20 sequential redos restored pointer 20 (clamped)');

  // 3. Validate VisualEditor.tsx Multi-Panel, Accordion & Undo/Redo UI Controls
  console.log('\n--- 3. VALIDATING VISUALEDITOR.TSX MULTI-PANEL & ACCORDION UI ---');
  const editorContent = fs.readFileSync(editorPath, 'utf-8');
  const requiredEditorTokens = [
    'editor-undo-btn',
    'editor-redo-btn',
    'editor-history-indicator',
    'editor-history-counter',
    'editor-outline-panel',
    'editor-section-outline',
    'editor-panels-container',
    'editor-expand-all-btn',
    'editor-collapse-all-btn',
    'accordion-toggle-structure',
    'accordion-toggle-header',
    'accordion-toggle-${section.id}',
    'toggleAccordion',
    'setAllAccordions',
    'keydown'
  ];

  for (const token of requiredEditorTokens) {
    if (!editorContent.includes(token)) {
      throw new Error(`FAIL in VisualEditor.tsx: Missing "${token}"`);
    }
    console.log(`✓ VisualEditor.tsx: Verified "${token}"`);
  }

  // 4. Validate ResumeContext.tsx History Exports
  console.log('\n--- 4. VALIDATING RESUMECONTEXT.TSX HISTORY API ---');
  const contextContent = fs.readFileSync(contextPath, 'utf-8');
  const requiredContextTokens = [
    'MAX_HISTORY_SIZE',
    'pushHistorySnapshot',
    'stepHistoryBack',
    'stepHistoryForward',
    'applyHistoryTransition',
    'historyIndex',
    'historyCount',
    'maxHistorySize'
  ];
  for (const token of requiredContextTokens) {
    if (!contextContent.includes(token)) {
      throw new Error(`FAIL in ResumeContext.tsx: Missing "${token}"`);
    }
    console.log(`✓ ResumeContext.tsx: Verified "${token}"`);
  }

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 16 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

try {
  runCheckpoint16Tests();
} catch (error) {
  console.error('\n❌ CHECKPOINT 16 TEST FAILED:\n', error);
  process.exit(1);
}
