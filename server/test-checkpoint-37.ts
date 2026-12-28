import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { latexService } from '../server/services/latexService.js';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint37Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 37: OVERLEAF LATEX GENERATION & SYNCHRONIZATION VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const latexSvcPath = path.resolve(baseDir, 'server', 'services', 'latexService.ts');
  const latexEditorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'LatexEditor.tsx');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  for (const file of [
    { name: 'server/services/latexService.ts', path: latexSvcPath },
    { name: 'src/components/workspace/LatexEditor.tsx', path: latexEditorPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/App.tsx', path: appPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Test special character escaping (&, %, _, #, $)
  const resume = deepCloneResume(createInitialResume());
  resume.summary = 'Improved R&D velocity by 45% with node_modules optimization & $100k savings #1.';
  const tex = latexService.generateLatex(resume);

  for (const expected of [
    '\\documentclass[letterpaper,11pt]{article}',
    '\\begin{document}',
    '\\end{document}',
    'R\\&D',
    '45\\%',
    'node\\_modules',
    '\\$100k',
    '\\#1'
  ]) {
    if (!tex.includes(expected)) {
      throw new Error(`FAIL: Generated LaTeX missing expected escaping or pdflatex directive: "${expected}"`);
    }
  }
  console.log('✓ LatexService: Escaped &, %, _, $, # and emitted valid pdflatex Overleaf document');

  const editorSrc = fs.readFileSync(latexEditorPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (/:\s*any\b/.test(editorSrc)) {
    throw new Error('FAIL: LatexEditor.tsx contains forbidden ": any" type');
  }
  for (const token of ['latex-editor-view', 'latex-copy-btn', 'latex-download-tex-btn', 'latex-source-editor', 'Copy TeX']) {
    if (!editorSrc.includes(token)) {
      throw new Error(`FAIL: LatexEditor.tsx missing token: "${token}"`);
    }
  }
  if (!appSrc.includes('<LatexEditor') || !routesSrc.includes("router.post('/compile-latex'")) {
    throw new Error('FAIL: App.tsx or api.ts missing LatexEditor wiring');
  }
  console.log('✓ Integration: Verified <LatexEditor /> mount in App.tsx and POST /api/compile-latex');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 37 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint37Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 37 VERIFICATION FAILED:', error);
  process.exit(1);
}
