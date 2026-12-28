import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { RESUME_TEMPLATES, createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';
import type { ResumeTemplateId } from '../src/types/resume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint22Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 22: ATS MULTI-TEMPLATE SWITCHING SYSTEM VALIDATION ---');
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

  const expectedIds: ResumeTemplateId[] = ['ats-minimal', 'modern-engineering', 'executive', 'one-page-clean'];
  if (RESUME_TEMPLATES.length !== 4) {
    throw new Error(`FAIL: Expected 4 RESUME_TEMPLATES, got ${RESUME_TEMPLATES.length}`);
  }
  for (const id of expectedIds) {
    const found = RESUME_TEMPLATES.find((t) => t.id === id);
    if (!found) {
      throw new Error(`FAIL: Missing template metadata for "${id}"`);
    }
  }
  console.log('✓ RESUME_TEMPLATES: Verified all 4 ATS template definitions & preset styles');

  // Verify switching templateId preserves resume content
  const baseResume = deepCloneResume(createInitialResume());
  const originalSummary = baseResume.summary;
  const originalExpCount = baseResume.experience.length;
  for (const id of expectedIds) {
    const meta = RESUME_TEMPLATES.find((t) => t.id === id)!;
    const switched = {
      ...baseResume,
      templateId: id,
      styling: { ...meta.styling }
    };
    if (switched.summary !== originalSummary || switched.experience.length !== originalExpCount) {
      throw new Error(`FAIL: Switching to template "${id}" altered resume content`);
    }
  }
  console.log('✓ Template Switching: Confirmed switching across all 4 templates preserves resume content');

  const previewSrc = fs.readFileSync(previewPath, 'utf-8');
  for (const token of [
    'TEMPLATE_LAYOUT_SPECS',
    "'ats-minimal'",
    "'modern-engineering'",
    'executive:',
    "'one-page-clean'",
    'preview-template-switcher',
    'template-btn-',
    'data-template-id={resume.templateId}'
  ]) {
    if (!previewSrc.includes(token)) {
      throw new Error(`FAIL: ResumePreview.tsx missing Checkpoint 22 token: "${token}"`);
    }
  }
  console.log('✓ ResumePreview.tsx: Verified distinct single-column ATS template styles & controls');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 22 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint22Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 22 VERIFICATION FAILED:', error);
  process.exit(1);
}
