import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createInitialResume,
  createEmptyResume,
  createDefaultSectionOrder,
  normalizeSectionOrder,
  isSectionEmpty,
  isSectionRenderable,
  getOrderedRenderableSections,
  toggleResumeSection,
  renameResumeSection,
  moveResumeSection,
  addCustomResumeSection,
  removeCustomResumeSection,
  generateLatexFromResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint14Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 14: DYNAMIC RESUME SECTION ORDERING & STRUCTURE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 14 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const typesPath = path.resolve(baseDir, 'src', 'types', 'resume.ts');
  const utilsPath = path.resolve(baseDir, 'src', 'utils', 'defaultResume.ts');
  const contextPath = path.resolve(baseDir, 'src', 'context', 'ResumeContext.tsx');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const appPath = path.resolve(baseDir, 'src', 'App.tsx');

  const requiredFiles = [
    { name: 'src/types/resume.ts', path: typesPath },
    { name: 'src/utils/defaultResume.ts', path: utilsPath },
    { name: 'src/context/ResumeContext.tsx', path: contextPath },
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/App.tsx', path: appPath }
  ];

  for (const file of requiredFiles) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Validate TypeScript Types (Zero 'any' & Section Config Types)
  console.log('\n--- 2. VALIDATING SECTION CONFIGURATION TYPES ---');
  const typesContent = fs.readFileSync(typesPath, 'utf-8');
  const anyMatches = typesContent.match(/:\s*any\b|any;|\bany\s*[,>\[\]]/g);
  if (anyMatches && anyMatches.length > 0) {
    throw new Error(`FAIL: Found explicit "any" types in src/types/resume.ts: ${JSON.stringify(anyMatches)}`);
  }
  console.log('✓ PASS: Zero "any" types in src/types/resume.ts');

  const requiredTypes = [
    'export type CoreSectionKey',
    'export interface ResumeSectionConfig',
    'sectionOrder?: ResumeSectionConfig[]',
    'enabled?: boolean;'
  ];
  for (const t of requiredTypes) {
    if (!typesContent.includes(t)) {
      throw new Error(`FAIL in src/types/resume.ts: Missing "${t}"`);
    }
    console.log(`✓ Verified type token: ${t}`);
  }

  // 3. Functional Unit Tests: Section Order, Toggles, Renames & Empty Omission
  console.log('\n--- 3. TESTING DYNAMIC SECTION MANAGEMENT & EMPTY OMISSION ---');

  const baseResume = createInitialResume();
  const initialSections = normalizeSectionOrder(baseResume);
  if (initialSections.length < 7) {
    throw new Error(`FAIL: Expected at least 7 normalized sections (6 core + custom), got ${initialSections.length}`);
  }
  console.log(`✓ normalizeSectionOrder(): Resolved ${initialSections.length} ordered sections`);

  // Test A: Toggling section off hides it from renderable sections & LaTeX without deleting underlying content
  const hiddenProjectsResume = toggleResumeSection(baseResume, 'projects');
  const projectsConfig = normalizeSectionOrder(hiddenProjectsResume).find((s) => s.id === 'projects');
  if (!projectsConfig || projectsConfig.enabled !== false) {
    throw new Error('FAIL: toggleResumeSection("projects") did not set enabled=false');
  }
  if (hiddenProjectsResume.projects.length === 0) {
    throw new Error('FAIL: Toggling section off deleted underlying project data');
  }
  const renderableAfterHide = getOrderedRenderableSections(hiddenProjectsResume);
  if (renderableAfterHide.some((s) => s.id === 'projects')) {
    throw new Error('FAIL: Hidden section still appeared in getOrderedRenderableSections()');
  }
  const latexAfterHide = generateLatexFromResume(hiddenProjectsResume);
  if (latexAfterHide.includes('\\section{Projects}')) {
    throw new Error('FAIL: Hidden Projects section still rendered in generated LaTeX');
  }
  console.log('✓ toggleResumeSection(): Disabled section hidden from preview & LaTeX while preserving data');

  // Test B: Re-enabling brings section back
  const reenabledResume = toggleResumeSection(hiddenProjectsResume, 'projects');
  if (!getOrderedRenderableSections(reenabledResume).some((s) => s.id === 'projects')) {
    throw new Error('FAIL: Re-enabling projects section did not restore it to renderable list');
  }
  console.log('✓ toggleResumeSection(): Re-enabled section cleanly restored');

  // Test C: Renaming section heading propagates to preview config and LaTeX
  const renamedResume = renameResumeSection(baseResume, 'experience', 'Career History & Impact');
  const expConfig = normalizeSectionOrder(renamedResume).find((s) => s.id === 'experience');
  if (!expConfig || expConfig.title !== 'Career History & Impact') {
    throw new Error('FAIL: renameResumeSection() did not update section title');
  }
  const renamedLatex = generateLatexFromResume(renamedResume);
  if (!renamedLatex.includes('\\section{Career History & Impact}')) {
    throw new Error('FAIL: Renamed section title did not propagate into generateLatexFromResume()');
  }
  console.log('✓ renameResumeSection(): Renamed section heading reflected in config & LaTeX output');

  // Test D: Reordering sections updates render order
  const reorderedResume = moveResumeSection(baseResume, 'education', 'up');
  const beforeIdx = initialSections.findIndex((s) => s.id === 'education');
  const afterIdx = normalizeSectionOrder(reorderedResume).findIndex((s) => s.id === 'education');
  if (afterIdx !== beforeIdx - 1) {
    throw new Error(`FAIL: moveResumeSection("education", "up") expected index ${beforeIdx - 1}, got ${afterIdx}`);
  }
  // Ensure baseResume wasn't mutated
  if (normalizeSectionOrder(baseResume).findIndex((s) => s.id === 'education') !== beforeIdx) {
    throw new Error('FAIL: moveResumeSection mutated source resume');
  }
  console.log(`✓ moveResumeSection(): Moved "education" from index ${beforeIdx} to ${afterIdx} immutably`);

  // Test E: Adding and removing custom sections
  const withCustom = addCustomResumeSection(baseResume, 'Patents & Research');
  if (withCustom.customSections.length !== baseResume.customSections.length + 1) {
    throw new Error('FAIL: addCustomResumeSection() did not append custom section');
  }
  const addedCustom = withCustom.customSections.find((cs) => cs.title === 'Patents & Research');
  if (!addedCustom) {
    throw new Error('FAIL: Newly added custom section missing from customSections');
  }
  if (!getOrderedRenderableSections(withCustom).some((s) => s.customSectionId === addedCustom.id)) {
    throw new Error('FAIL: Newly added custom section not registered in renderable sections');
  }
  const customLatex = generateLatexFromResume(withCustom);
  if (!customLatex.includes('\\section{Patents & Research}')) {
    throw new Error('FAIL: Newly added custom section missing from LaTeX output');
  }
  console.log('✓ addCustomResumeSection(): Added "Patents & Research" custom section to schema & LaTeX');

  const withoutCustom = removeCustomResumeSection(withCustom, addedCustom.id);
  if (withoutCustom.customSections.some((cs) => cs.id === addedCustom.id)) {
    throw new Error('FAIL: removeCustomResumeSection() failed to delete custom section');
  }
  if (normalizeSectionOrder(withoutCustom).some((s) => s.id === addedCustom.id)) {
    throw new Error('FAIL: removeCustomResumeSection() left orphan entry in sectionOrder');
  }
  console.log('✓ removeCustomResumeSection(): Cleanly removed custom section and cleaned sectionOrder');

  // Test F: Empty sections are gracefully omitted from final rendered output
  const emptyResume = createEmptyResume('Empty Test', 'ats-minimal');
  const emptySections = normalizeSectionOrder(emptyResume);
  for (const sec of emptySections) {
    if (!isSectionEmpty(emptyResume, sec)) {
      throw new Error(`FAIL: Section "${sec.id}" on empty resume reported as non-empty`);
    }
    if (isSectionRenderable(emptyResume, sec)) {
      throw new Error(`FAIL: Empty section "${sec.id}" reported as renderable`);
    }
  }
  const emptyRenderable = getOrderedRenderableSections(emptyResume);
  if (emptyRenderable.length !== 0) {
    throw new Error(`FAIL: Expected 0 renderable sections for empty resume, got ${emptyRenderable.length}`);
  }
  const emptyLatex = generateLatexFromResume(emptyResume);
  if (emptyLatex.includes('\\section{Experience}') || emptyLatex.includes('\\section{Projects}')) {
    throw new Error('FAIL: Empty sections emitted LaTeX \\section headers');
  }
  console.log('✓ PASS: Empty sections (including empty skill categories) gracefully omitted from preview & LaTeX');

  // 4. Validate VisualEditor.tsx Controls
  console.log('\n--- 4. VALIDATING VISUALEDITOR.TSX CONTROLS ---');
  const editorContent = fs.readFileSync(editorPath, 'utf-8');
  const requiredEditorTokens = [
    'export const VisualEditor',
    'section-structure-manager',
    'add-custom-section-input',
    'add-custom-section-btn',
    'editor-add-skill-category',
    'toggleSection',
    'renameSection',
    'moveSection',
    'addCustomSection',
    'removeCustomSection',
    'isSectionEmpty',
    'Empty — Omitted in Preview'
  ];
  for (const token of requiredEditorTokens) {
    if (!editorContent.includes(token)) {
      throw new Error(`FAIL in VisualEditor.tsx: Missing "${token}"`);
    }
    console.log(`✓ VisualEditor.tsx: Verified "${token}"`);
  }

  // 5. Validate ResumePreview.tsx Dynamic Rendering
  console.log('\n--- 5. VALIDATING RESUMEPREVIEW.TSX DYNAMIC SCHEMA RENDERING ---');
  const previewContent = fs.readFileSync(previewPath, 'utf-8');
  const requiredPreviewTokens = [
    'export const ResumePreview',
    'getOrderedRenderableSections',
    'renderableSections.map(renderSectionContent)',
    'resume-document-paper',
    'All sections are either empty or toggled off'
  ];
  for (const token of requiredPreviewTokens) {
    if (!previewContent.includes(token)) {
      throw new Error(`FAIL in ResumePreview.tsx: Missing "${token}"`);
    }
    console.log(`✓ ResumePreview.tsx: Verified "${token}"`);
  }

  // 6. Validate ResumeContext & App.tsx Integration
  console.log('\n--- 6. VALIDATING RESUMECONTEXT & APP.TSX INTEGRATION ---');
  const contextContent = fs.readFileSync(contextPath, 'utf-8');
  for (const fn of ['sectionOrder', 'toggleSection', 'renameSection', 'moveSection', 'addCustomSection', 'removeCustomSection']) {
    if (!contextContent.includes(fn)) {
      throw new Error(`FAIL in ResumeContext.tsx: Missing "${fn}"`);
    }
    console.log(`✓ ResumeContext.tsx: Verified "${fn}"`);
  }

  const appContent = fs.readFileSync(appPath, 'utf-8');
  if (!appContent.includes('<VisualEditor />')) {
    throw new Error('FAIL in App.tsx: <VisualEditor /> not rendered in editor tab');
  }
  if (!appContent.includes('<ResumePreview')) {
    throw new Error('FAIL in App.tsx: <ResumePreview /> not rendered in preview tab');
  }
  console.log('✓ App.tsx: Verified <VisualEditor /> and <ResumePreview /> integration');

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 14 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

try {
  runCheckpoint14Tests();
} catch (error) {
  console.error('\n❌ CHECKPOINT 14 TEST FAILED:\n', error);
  process.exit(1);
}
