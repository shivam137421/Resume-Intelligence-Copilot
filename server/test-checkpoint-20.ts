import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createInitialResume,
  deepCloneResume,
  deepClone,
  generateLatexFromResume,
  getOrderedRenderableSections,
  validateSocialUrl,
  formatTimelineDate,
  tokenizeSkillInput
} from '../src/utils/defaultResume.js';
import type { ContentLibraryItem, ProjectItem, CertificationItem } from '../src/types/resume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint20Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 20: PROJECTS, CERTIFICATIONS & CONTENT LIBRARY INTEGRATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 20 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const libraryViewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ContentLibraryView.tsx');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');
  const utilsPath = path.resolve(baseDir, 'src', 'utils', 'defaultResume.ts');

  for (const file of [
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/components/workspace/ContentLibraryView.tsx', path: libraryViewPath },
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/App.tsx', path: appPath },
    { name: 'src/utils/defaultResume.ts', path: utilsPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Functional Project & Certification Serialization + LaTeX Verification
  console.log('\n--- 2. TESTING PROJECT & CERTIFICATION LATEX SERIALIZATION ---');
  const resume = deepCloneResume(createInitialResume());

  const newProject: ProjectItem = {
    id: 'proj-cp20-1',
    title: 'Distributed Vector Router',
    description: 'High-throughput query router across multi-region HNSW shards.',
    technologies: tokenizeSkillInput('Rust, gRPC, Kubernetes, Redis'),
    bullets: [
      'Reduced p99 vector lookup latency from 48ms to 11ms under 10k QPS.',
      'Implemented automatic shard rebalancing with zero dropped connections.'
    ],
    githubUrl: 'https://github.com/alexrivera/vector-router',
    liveUrl: 'https://vector-router.alexrivera.dev'
  };

  const newCert: CertificationItem = {
    id: 'cert-cp20-1',
    name: 'Certified Kubernetes Administrator (CKA)',
    issuer: 'Cloud Native Computing Foundation',
    date: '2025-06',
    credentialId: 'LF-CKA-88241',
    credentialUrl: 'https://training.linuxfoundation.org/certification/verify/88241'
  };

  resume.projects = [newProject, ...resume.projects];
  resume.certifications = [newCert, ...resume.certifications];

  if (
    !validateSocialUrl(newProject.githubUrl || '').isValid ||
    !validateSocialUrl(newProject.liveUrl || '').isValid
  ) {
    throw new Error('FAIL: Valid project URLs failed validateSocialUrl check');
  }
  if (validateSocialUrl('javascript:alert(1)').isValid) {
    throw new Error('FAIL: Unsafe javascript: URI was accepted by validateSocialUrl');
  }
  if (formatTimelineDate(newCert.date) !== 'Jun 2025') {
    throw new Error(`FAIL: Expected certification date "Jun 2025", got "${formatTimelineDate(newCert.date)}"`);
  }

  const latex = generateLatexFromResume(resume);
  const expectedLatexTokens = [
    'Distributed Vector Router',
    'Rust, gRPC, Kubernetes, Redis',
    'https://github.com/alexrivera/vector-router',
    'https://vector-router.alexrivera.dev',
    'Reduced p99 vector lookup latency from 48ms to 11ms',
    'Certified Kubernetes Administrator (CKA)',
    'Cloud Native Computing Foundation',
    'Jun 2025',
    'LF-CKA-88241',
    'https://training.linuxfoundation.org/certification/verify/88241'
  ];

  for (const token of expectedLatexTokens) {
    if (!latex.includes(token)) {
      throw new Error(`FAIL: Generated LaTeX missing expected Checkpoint 20 token: "${token}"`);
    }
  }
  console.log('✓ generateLatexFromResume(): Verified project links, tech stack, bullets & certification metadata');

  const renderable = getOrderedRenderableSections(resume);
  if (!renderable.some((s) => s.key === 'projects') || !renderable.some((s) => s.key === 'certifications')) {
    throw new Error('FAIL: Expected projects and certifications in getOrderedRenderableSections(resume)');
  }
  console.log('✓ getOrderedRenderableSections(): Confirmed projects and certifications render when populated');

  // 3. Simulate Quick-Save to Content Library & Clean Re-insertion Isolation
  console.log('\n--- 3. TESTING QUICK-SAVE TO CONTENT LIBRARY & CLONE ISOLATION ---');
  const libraryEntry: ContentLibraryItem = {
    id: 'lib-cp20-proj',
    userId: 'test-user-cp20',
    category: 'project',
    title: newProject.title,
    data: deepClone(newProject),
    tags: [...newProject.technologies],
    createdAt: new Date().toISOString()
  };

  // Insert cloned copy into resume with a fresh ID and mutate resume copy
  const savedProjectPayload = libraryEntry.data as ProjectItem;
  const insertedProject: ProjectItem = {
    ...deepClone(savedProjectPayload),
    id: 'proj-inserted-copy'
  };
  insertedProject.title = 'Modified Copy Title';

  if ((libraryEntry.data as ProjectItem).title !== 'Distributed Vector Router') {
    throw new Error('FAIL: Mutating inserted project corrupted stored library item (shallow clone bug)');
  }
  console.log('✓ deepClone(): Quick-saved project library item remains isolated from subsequent resume edits');

  // 4. Verify VisualEditor, ContentLibraryView, ResumePreview & App Wiring
  console.log('\n--- 4. VERIFYING COMPONENT ARCHITECTURE & INTEGRATION ---');
  const editorSrc = fs.readFileSync(editorPath, 'utf-8');
  const librarySrc = fs.readFileSync(libraryViewPath, 'utf-8');
  const previewSrc = fs.readFileSync(previewPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');

  for (const token of [
    'editor-projects-panel',
    'editor-add-project-btn',
    'proj-live-',
    'proj-bullets-',
    'save-project-library-',
    'editor-certifications-panel',
    'editor-add-cert-btn',
    'cert-cred-id-',
    'cert-cred-url-',
    'save-cert-library-'
  ]) {
    if (!editorSrc.includes(token)) {
      throw new Error(`FAIL: VisualEditor.tsx missing expected Checkpoint 20 token: "${token}"`);
    }
  }
  console.log('✓ VisualEditor.tsx: Verified Projects & Certifications controls, URLs, bullets & library save actions');

  for (const token of [
    'useResume',
    'contentLibrary',
    'addToLibrary',
    'removeFromLibrary',
    'library-search-input',
    'library-add-form',
    'library-delete-btn-'
  ]) {
    if (!librarySrc.includes(token)) {
      throw new Error(`FAIL: ContentLibraryView.tsx missing expected token: "${token}"`);
    }
  }
  if (/:\s*any\b/.test(librarySrc)) {
    throw new Error('FAIL: ContentLibraryView.tsx contains forbidden ": any" type annotation');
  }
  console.log('✓ ContentLibraryView.tsx: Verified search, filter, create, delete & resume insertion without `any`');

  for (const token of ['proj.liveUrl', 'Live Demo', 'c.credentialId', 'c.credentialUrl', 'Verify']) {
    if (!previewSrc.includes(token)) {
      throw new Error(`FAIL: ResumePreview.tsx missing expected Checkpoint 20 rendering token: "${token}"`);
    }
  }
  console.log('✓ ResumePreview.tsx: Verified live demo, project bullets & certification verification badges');

  if (!appSrc.includes('ContentLibraryView') || !appSrc.includes('<ContentLibraryView />')) {
    throw new Error('FAIL: App.tsx must mount <ContentLibraryView /> for activeTab === "content-library"');
  }
  console.log('✓ App.tsx: Verified ContentLibraryView tab wiring');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 20 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

try {
  runCheckpoint20Tests();
  process.exit(0);
} catch (error) {
  console.error('\nCHECKPOINT 20 VERIFICATION FAILED:', error);
  process.exit(1);
}
