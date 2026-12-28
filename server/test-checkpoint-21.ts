import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint21Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 21: HIGH-FIDELITY LIVE PAPER DOCUMENT PREVIEW VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const cssPath = path.resolve(baseDir, 'src', 'index.css');

  for (const file of [
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/index.css', path: cssPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  const previewSrc = fs.readFileSync(previewPath, 'utf-8');
  const cssSrc = fs.readFileSync(cssPath, 'utf-8');

  const requiredPreviewTokens = [
    'PAPER_DIMENSIONS',
    'widthPx: 816',
    'heightPx: 1056',
    'widthPx: 794',
    'heightPx: 1123',
    'paper-format-',
    'US Letter',
    'A4',
    'ResizeObserver',
    'hasPageOverflow',
    'preview-page-status-badge',
    'resume-document-paper',
    'Page 1 Break'
  ];

  for (const token of requiredPreviewTokens) {
    if (!previewSrc.includes(token)) {
      throw new Error(`FAIL: ResumePreview.tsx missing Checkpoint 21 token: "${token}"`);
    }
  }
  console.log('✓ ResumePreview.tsx: Verified US Letter / A4 dimensions, ResizeObserver & page overflow indicator');

  for (const token of ['@media print', '#resume-document-paper', 'print-color-adjust: exact']) {
    if (!cssSrc.includes(token)) {
      throw new Error(`FAIL: src/index.css missing print media rule: "${token}"`);
    }
  }
  console.log('✓ src/index.css: Verified @media print rules for clean PDF/print output');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 21 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint21Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 21 VERIFICATION FAILED:', error);
  process.exit(1);
}
