import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  formatTimelineDate,
  validateDateRange,
  sortChronologicalDesc,
  analyzeBulletQuality,
  addExperienceBullet,
  moveExperienceBullet,
  removeExperienceBullet,
  createInitialResume,
  deepCloneResume,
  generateLatexFromResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint19Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 19: WORK EXPERIENCE & EDUCATION TIMELINE EDITOR VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 19 files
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

  // 2. Date Formatting & Consistency Validation
  console.log('\n--- 2. TESTING TIMELINE DATE FORMATTING & RANGE CONSISTENCY ---');
  if (formatTimelineDate('2023-01') !== 'Jan 2023') {
    throw new Error(`FAIL: Expected "Jan 2023", got "${formatTimelineDate('2023-01')}"`);
  }
  if (formatTimelineDate('Present') !== 'Present') {
    throw new Error(`FAIL: Expected "Present", got "${formatTimelineDate('Present')}"`);
  }
  console.log('✓ formatTimelineDate(): Formatted "2023-01" -> "Jan 2023", "Present" -> "Present"');

  const validRange = validateDateRange('2021-06', '2022-12', false);
  const currentRange = validateDateRange('2023-01', '', true);
  const invalidRange = validateDateRange('2024-05', '2022-01', false);
  if (!validRange.isValid || !currentRange.isValid || invalidRange.isValid) {
    throw new Error('FAIL: validateDateRange returned unexpected validation states');
  }
  console.log('✓ validateDateRange(): Verified chronological range checks (including Present roles)');

  // 3. Reverse-Chronological Sorting
  console.log('\n--- 3. TESTING CHRONOLOGICAL TIMELINE SORTING ---');
  const unsorted = [
    { id: '1', startDate: '2018-01', endDate: '2020-05', current: false },
    { id: '2', startDate: '2023-02', endDate: 'Present', current: true },
    { id: '3', startDate: '2020-06', endDate: '2023-01', current: false }
  ];
  const sorted = sortChronologicalDesc(unsorted);
  if (sorted[0].id !== '2' || sorted[1].id !== '3' || sorted[2].id !== '1') {
    throw new Error(`FAIL: sortChronologicalDesc produced wrong order: ${sorted.map((s) => s.id).join(',')}`);
  }
  console.log('✓ sortChronologicalDesc(): Sorted Present -> 2023-01 -> 2020-05 cleanly');

  // 4. Bullet Action Verb & Metric Analysis + Dynamic Add / Reorder / Delete Checklist
  console.log('\n--- 4. TESTING DYNAMIC BULLET ADD, EDIT, REORDER & DELETE ---');
  const qStrong = analyzeBulletQuality('Architected high-concurrency microservices cutting latency by 45%.');
  const qWeak = analyzeBulletQuality('Worked on backend tasks.');
  if (!qStrong.hasActionVerb || !qStrong.hasMetric || qWeak.hasActionVerb || qWeak.hasMetric) {
    throw new Error('FAIL: analyzeBulletQuality did not distinguish strong quantified bullets from weak bullets');
  }
  console.log('✓ analyzeBulletQuality(): Verified action verb & metric detection');

  let resume = deepCloneResume(createInitialResume());
  // Add a fresh role with 3 bullets (Testing Checklist: Add work experience with 3 bullets; edit text; delete 1 bullet; verify preview)
  resume.experience.unshift({
    id: 'exp-test-19',
    company: 'ScaleSystems AI',
    position: 'Staff Platform Engineer',
    location: 'Seattle, WA',
    startDate: '2025-02',
    endDate: 'Present',
    current: true,
    bullets: []
  });

  resume = addExperienceBullet(resume, 0, 'Bullet Alpha - initial');
  resume = addExperienceBullet(resume, 0, 'Bullet Beta - initial');
  resume = addExperienceBullet(resume, 0, 'Bullet Gamma - initial');
  if (resume.experience[0].bullets.length !== 3) {
    throw new Error(`FAIL: Expected 3 bullets after adding 3, got ${resume.experience[0].bullets.length}`);
  }

  // Edit bullet 1 text
  resume.experience[0].bullets[0] = 'Architected distributed event bus handling 100k events/sec.';

  // Reorder bullet 2 ("Bullet Beta") up to index 0
  resume = moveExperienceBullet(resume, 0, 1, 'up');
  if (
    resume.experience[0].bullets[0] !== 'Bullet Beta - initial' ||
    resume.experience[0].bullets[1] !== 'Architected distributed event bus handling 100k events/sec.'
  ) {
    throw new Error('FAIL: moveExperienceBullet("up") failed');
  }

  // Delete 1 bullet ("Bullet Gamma") -> remaining 2 bullets
  resume = removeExperienceBullet(resume, 0, 2);
  if (resume.experience[0].bullets.length !== 2) {
    throw new Error(`FAIL: Expected 2 bullets after deleting 1, got ${resume.experience[0].bullets.length}`);
  }

  // Verify LaTeX & coursework serialization
  const latexOut = generateLatexFromResume(resume);
  if (
    !latexOut.includes('ScaleSystems AI') ||
    !latexOut.includes('Feb 2025 -- Present') ||
    !latexOut.includes('Relevant Coursework:')
  ) {
    throw new Error('FAIL: Updated experience dates or education coursework missing in LaTeX export');
  }
  console.log('✓ Checklist passed: Added role with 3 bullets, edited, reordered, deleted 1 bullet, and verified formatted timeline + coursework in LaTeX');

  // 5. Structural Audit of VisualEditor.tsx & ResumePreview.tsx
  console.log('\n--- 5. VALIDATING VISUALEDITOR.TSX & RESUMEPREVIEW.TSX ---');
  const editorContent = fs.readFileSync(editorPath, 'utf-8');
  const requiredEditorTokens = [
    'editor-experience-panel',
    'editor-sort-experience-btn',
    'editor-add-experience-btn',
    'exp-company-',
    'exp-position-',
    'exp-location-',
    'exp-startdate-',
    'exp-enddate-',
    'exp-current-',
    'exp-bullets-',
    'move-bullet-up-',
    'move-bullet-down-',
    'exp-bullet-input-',
    'remove-bullet-',
    'add-bullet-btn-',
    'editor-education-panel',
    'editor-sort-education-btn',
    'editor-add-education-btn',
    'edu-institution-',
    'edu-degree-',
    'edu-field-',
    'edu-location-',
    'edu-startdate-',
    'edu-enddate-',
    'edu-gpa-',
    'edu-coursework-input-',
    'edu-coursework-pill-',
    'analyzeBulletQuality',
    'validateDateRange',
    'formatTimelineDate'
  ];
  for (const token of requiredEditorTokens) {
    if (!editorContent.includes(token)) {
      throw new Error(`FAIL in VisualEditor.tsx: Missing "${token}"`);
    }
    console.log(`✓ VisualEditor.tsx: Verified "${token}"`);
  }

  const previewContent = fs.readFileSync(previewPath, 'utf-8');
  for (const token of ['formatTimelineDate', 'relevantCoursework', 'Relevant Coursework:']) {
    if (!previewContent.includes(token)) {
      throw new Error(`FAIL in ResumePreview.tsx: Missing "${token}"`);
    }
    console.log(`✓ ResumePreview.tsx: Verified "${token}"`);
  }

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 19 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

try {
  runCheckpoint19Tests();
} catch (error) {
  console.error('\n❌ CHECKPOINT 19 TEST FAILED:\n', error);
  process.exit(1);
}
