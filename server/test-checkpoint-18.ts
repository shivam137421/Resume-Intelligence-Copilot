import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SKILL_CATEGORY_PRESETS,
  computeSummaryStats,
  tokenizeSkillInput,
  addResumeSkillCategory,
  renameResumeSkillCategory,
  removeResumeSkillCategory,
  createInitialResume,
  getOrderedRenderableSections,
  generateLatexFromResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint18Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 18: EXECUTIVE SUMMARY & CATEGORIZED SKILLS EDITOR CHECK ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 18 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const utilsPath = path.resolve(baseDir, 'src', 'utils', 'defaultResume.ts');

  for (const file of [
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/utils/defaultResume.ts', path: utilsPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Test Executive Summary Word Counter & ATS Readability Guidance
  console.log('\n--- 2. TESTING SUMMARY WORD COUNTER & STATS ---');
  const emptyStats = computeSummaryStats('   ');
  if (emptyStats.words !== 0 || emptyStats.status !== 'empty') {
    throw new Error(`FAIL: Expected empty summary stats, got ${JSON.stringify(emptyStats)}`);
  }

  const shortStats = computeSummaryStats('Full stack software engineer.');
  if (shortStats.words !== 4 || shortStats.status !== 'short') {
    throw new Error(`FAIL: Expected short summary stats (4 words), got ${JSON.stringify(shortStats)}`);
  }

  const baseResume = createInitialResume();
  const optimalStats = computeSummaryStats(baseResume.summary);
  if (optimalStats.words < 25 || optimalStats.status !== 'optimal') {
    throw new Error(`FAIL: Expected optimal summary stats for default resume, got ${JSON.stringify(optimalStats)}`);
  }
  console.log(
    `✓ Summary stats verified: empty=0w, short=4w, optimal=${optimalStats.words}w (${optimalStats.characters} chars, ~${optimalStats.readingSeconds}s scan)`
  );

  // 3. Test Skill Tokenization & Deduplication
  console.log('\n--- 3. TESTING COMMA-SEPARATED SKILL TOKENIZATION ---');
  const parsed = tokenizeSkillInput('PyTorch, TensorFlow, pytorch,  LangChain , OpenAI API; ');
  if (
    parsed.length !== 4 ||
    parsed[0] !== 'PyTorch' ||
    parsed[1] !== 'TensorFlow' ||
    parsed[2] !== 'LangChain' ||
    parsed[3] !== 'OpenAI API'
  ) {
    throw new Error(`FAIL: tokenizeSkillInput produced unexpected tokens: ${JSON.stringify(parsed)}`);
  }
  console.log(`✓ Tokenized & deduplicated skill list cleanly: ${JSON.stringify(parsed)}`);

  // 4. Test Skill Presets & Checklist ("AI & ML" with "PyTorch, TensorFlow")
  console.log('\n--- 4. TESTING SKILL CATEGORY CREATOR, RENAME, POPULATE & DELETE ---');
  const expectedPresets = ['Languages', 'Frameworks', 'Cloud', 'Databases', 'AI & ML'];
  for (const presetName of expectedPresets) {
    if (!SKILL_CATEGORY_PRESETS.some((p) => p.category === presetName)) {
      throw new Error(`FAIL: Missing preset skill category "${presetName}"`);
    }
  }
  console.log(`✓ Verified all ${expectedPresets.length} skill taxonomy presets`);

  // Add "AI & ML" category populated with "PyTorch, TensorFlow"
  const withAiMl = addResumeSkillCategory(baseResume, 'AI & ML', tokenizeSkillInput('PyTorch, TensorFlow'));
  const aiCat = withAiMl.skills.find((s) => s.category === 'AI & ML');
  if (!aiCat || aiCat.skills.join(', ') !== 'PyTorch, TensorFlow') {
    throw new Error('FAIL: Failed to add "AI & ML" skill category with PyTorch, TensorFlow');
  }

  // Verify Live Preview / Renderable Sections & LaTeX Sync include AI & ML + PyTorch, TensorFlow
  const renderable = getOrderedRenderableSections(withAiMl);
  if (!renderable.some((sec) => sec.key === 'skills')) {
    throw new Error('FAIL: Skills section missing from renderable sections');
  }
  const latexOut = generateLatexFromResume(withAiMl);
  if (!latexOut.includes('\\textbf{AI & ML}: PyTorch, TensorFlow')) {
    throw new Error('FAIL: LaTeX output missing newly added AI & ML skill category');
  }
  console.log('✓ Added "AI & ML" with "PyTorch, TensorFlow" and verified render pipeline & LaTeX sync');

  // Rename category
  const renamed = renameResumeSkillCategory(withAiMl, aiCat.id, 'Deep Learning & AI');
  if (!renamed.skills.some((s) => s.id === aiCat.id && s.category === 'Deep Learning & AI')) {
    throw new Error('FAIL: renameResumeSkillCategory failed');
  }
  console.log('✓ Renamed skill category to "Deep Learning & AI"');

  // Delete category
  const deleted = removeResumeSkillCategory(renamed, aiCat.id);
  if (deleted.skills.some((s) => s.id === aiCat.id)) {
    throw new Error('FAIL: removeResumeSkillCategory failed');
  }
  console.log('✓ Deleted skill category cleanly');

  // 5. Structural Audit of VisualEditor.tsx & ResumePreview.tsx
  console.log('\n--- 5. VALIDATING VISUALEDITOR.TSX & RESUMEPREVIEW.TSX ---');
  const editorContent = fs.readFileSync(editorPath, 'utf-8');
  const requiredEditorTokens = [
    'editor-summary-panel',
    'summary-word-count',
    'summary-char-count',
    'summary-ats-guidance',
    'editor-summary-textarea',
    'editor-clear-summary-btn',
    'editor-skills-panel',
    'editor-skill-creator-bar',
    'editor-total-skills-badge',
    'new-skill-category-input',
    'editor-add-skill-category',
    'quick-add-skill-',
    'skill-category-card-',
    'skill-category-title-',
    'skill-category-tags-input-',
    'skill-tag-pill-',
    'remove-skill-category-',
    'computeSummaryStats',
    'tokenizeSkillInput',
    'SKILL_CATEGORY_PRESETS'
  ];

  for (const token of requiredEditorTokens) {
    if (!editorContent.includes(token)) {
      throw new Error(`FAIL in VisualEditor.tsx: Missing "${token}"`);
    }
    console.log(`✓ VisualEditor.tsx: Verified "${token}"`);
  }

  const previewContent = fs.readFileSync(previewPath, 'utf-8');
  if (!previewContent.includes("case 'skills':") || !previewContent.includes('sk.skills.join')) {
    throw new Error('FAIL in ResumePreview.tsx: Categorized skills rendering block missing');
  }
  console.log('✓ ResumePreview.tsx: Categorized skills live paper canvas rendering verified');

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 18 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

try {
  runCheckpoint18Tests();
} catch (error) {
  console.error('\n❌ CHECKPOINT 18 TEST FAILED:\n', error);
  process.exit(1);
}
