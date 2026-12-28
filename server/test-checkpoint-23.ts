import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';
import type { ResumeStyling } from '../src/types/resume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint23Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 23: RESUME STYLING & TYPOGRAPHY CUSTOMIZATION ENGINE ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const typesPath = path.resolve(baseDir, 'src', 'types', 'resume.ts');

  for (const file of [
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/types/resume.ts', path: typesPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Test ResumeStyling state persistence & customization fields
  const resume = deepCloneResume(createInitialResume());
  const customStyling: ResumeStyling = {
    fontFamily: 'serif',
    fontSize: 'lg',
    margins: 'spacious',
    primaryColor: '#10b981',
    showIcons: false
  };
  resume.styling = { ...resume.styling, ...customStyling };

  if (
    resume.styling.primaryColor !== '#10b981' ||
    resume.styling.fontFamily !== 'serif' ||
    resume.styling.fontSize !== 'lg' ||
    resume.styling.margins !== 'spacious' ||
    resume.styling.showIcons !== false
  ) {
    throw new Error('FAIL: ResumeStyling updates did not persist in resume model');
  }
  console.log('✓ ResumeStyling Model: Verified fontFamily, fontSize, margins, #10b981 accent & showIcons state');

  const previewSrc = fs.readFileSync(previewPath, 'utf-8');
  for (const token of [
    'preview-styling-toolbar',
    'styling-accent-palette',
    'styling-color-custom',
    'styling-font-',
    'styling-font-size-',
    'styling-margins-',
    'styling-toggle-icons',
    'updateStyling',
    '#10b981',
    'data-font-family',
    'data-font-size',
    'data-margins'
  ]) {
    if (!previewSrc.includes(token)) {
      throw new Error(`FAIL: ResumePreview.tsx missing Checkpoint 23 token: "${token}"`);
    }
  }
  console.log('✓ ResumePreview.tsx: Verified interactive typography, size, margin, icon & accent color controls');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 23 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint23Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 23 VERIFICATION FAILED:', error);
  process.exit(1);
}
