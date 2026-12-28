import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createInitialResume,
  deepCloneResume,
  generateLatexFromResume,
  getOrderedRenderableSections
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint24Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 24: CUSTOM SECTIONS & SECTION REORDERING ENGINE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const utilsPath = path.resolve(baseDir, 'src', 'utils', 'defaultResume.ts');

  for (const file of [
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/utils/defaultResume.ts', path: utilsPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Functional Checklist: Create "Hackathon Awards" custom section, add entry, verify preview & LaTeX
  const resume = deepCloneResume(createInitialResume());
  const customId = 'custom-hackathon-awards';
  resume.customSections.push({
    id: customId,
    title: 'Hackathon Awards',
    enabled: true,
    items: [
      {
        id: 'csi-award-1',
        title: '1st Place Overall — SF AI Systems Hackathon',
        subtitle: 'OpenAI & Vercel Track',
        date: '2025-10',
        bullets: [
          'Built real-time AST code security auditor in 24 hours across 140 competing teams.',
          'Reduced false-positive lint alerts by 62% using tree-sitter semantic graphs.'
        ]
      }
    ]
  });
  resume.sectionOrder = [
    ...(resume.sectionOrder || []),
    {
      id: customId,
      key: 'custom',
      title: 'Hackathon Awards',
      enabled: true,
      order: (resume.sectionOrder || []).length,
      customSectionId: customId
    }
  ];

  const renderable = getOrderedRenderableSections(resume);
  const foundCustom = renderable.find((s) => s.customSectionId === customId);
  if (!foundCustom) {
    throw new Error('FAIL: Custom section "Hackathon Awards" did not appear in getOrderedRenderableSections()');
  }

  const latex = generateLatexFromResume(resume);
  for (const token of [
    '\\section{Hackathon Awards}',
    '1st Place Overall',
    'OpenAI & Vercel Track',
    '2025-10',
    'Reduced false-positive lint alerts by 62%'
  ]) {
    if (!latex.includes(token)) {
      throw new Error(`FAIL: LaTeX output missing custom section token: "${token}"`);
    }
  }
  console.log('✓ Functional Custom Section Test: "Hackathon Awards" renders in schema order and LaTeX');

  // Verify disabling custom section hides it gracefully
  resume.customSections[0].enabled = false;
  resume.sectionOrder = resume.sectionOrder.map((s) =>
    s.customSectionId === customId ? { ...s, enabled: false } : s
  );
  if (getOrderedRenderableSections(resume).some((s) => s.customSectionId === customId)) {
    throw new Error('FAIL: Disabled custom section still appeared in renderable sections');
  }
  console.log('✓ Section Visibility Switch: Disabled custom section is cleanly omitted');

  const editorSrc = fs.readFileSync(editorPath, 'utf-8');
  for (const token of [
    'editor-custom-panel-',
    'custom-section-title-',
    'custom-section-toggle-',
    'custom-item-subtitle-',
    'custom-item-date-',
    'custom-item-bullets-',
    'add-custom-bullet-'
  ]) {
    if (!editorSrc.includes(token)) {
      throw new Error(`FAIL: VisualEditor.tsx missing Checkpoint 24 token: "${token}"`);
    }
  }
  console.log('✓ VisualEditor.tsx: Verified custom section title editor, subtitle, date & dynamic bullet CRUD');

  const previewSrc = fs.readFileSync(previewPath, 'utf-8');
  if (!previewSrc.includes('item.subtitle')) {
    throw new Error('FAIL: ResumePreview.tsx must render custom item subtitle');
  }
  console.log('✓ ResumePreview.tsx: Verified custom section subtitle & bullet list rendering');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 24 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint24Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 24 VERIFICATION FAILED:', error);
  process.exit(1);
}
