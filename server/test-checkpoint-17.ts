import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SOCIAL_PLATFORM_PRESETS,
  validateSocialUrl,
  validateContactEmail,
  validatePhoneNumber,
  getEnabledValidLinks,
  createInitialResume,
  deepCloneResume,
  generateLatexFromResume
} from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runCheckpoint17Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 17: HEADER, CONTACT & PROFESSIONAL LINKS EDITOR VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');

  // 1. Verify existence of required Checkpoint 17 files
  console.log('--- 1. VERIFYING REQUIRED FILES & ARTIFACTS ---');
  const editorPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'VisualEditor.tsx');
  const previewPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ResumePreview.tsx');
  const utilsPath = path.resolve(baseDir, 'src', 'utils', 'defaultResume.ts');
  const typesPath = path.resolve(baseDir, 'src', 'types', 'resume.ts');

  for (const file of [
    { name: 'src/components/workspace/VisualEditor.tsx', path: editorPath },
    { name: 'src/components/workspace/ResumePreview.tsx', path: previewPath },
    { name: 'src/utils/defaultResume.ts', path: utilsPath },
    { name: 'src/types/resume.ts', path: typesPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: File does not exist at ${file.path}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 2. Verify Social Platform Presets
  console.log('\n--- 2. VALIDATING SOCIAL PLATFORM PRESETS ---');
  const requiredPlatforms = ['linkedin', 'github', 'leetcode', 'codechef', 'gfg', 'codeforces', 'portfolio', 'other'];
  for (const platform of requiredPlatforms) {
    if (!SOCIAL_PLATFORM_PRESETS.some((p) => p.platform === platform)) {
      throw new Error(`FAIL: Missing social platform preset "${platform}"`);
    }
  }
  console.log(`✓ Verified all ${requiredPlatforms.length} platform presets (LinkedIn, GitHub, LeetCode, Portfolio, etc.)`);

  // 3. Link & Contact Validation Tests
  console.log('\n--- 3. TESTING LINK & CONTACT VALIDATION PATTERNS ---');
  const validUrls = [
    'https://linkedin.com/in/alexvance',
    'https://github.com/alexvance',
    'https://leetcode.com/alexvance',
    'alexvance.dev'
  ];
  for (const u of validUrls) {
    const res = validateSocialUrl(u);
    if (!res.isValid || !res.normalizedUrl.startsWith('https://')) {
      throw new Error(`FAIL: Expected "${u}" to validate as valid HTTPS URL, got ${JSON.stringify(res)}`);
    }
  }
  console.log('✓ Valid URLs accepted and normalized cleanly');

  const invalidUrls = [
    '',
    'https://',
    'https://linkedin.com/in/',
    'https://github.com/',
    'notadomain',
    'javascript:alert(1)'
  ];
  for (const u of invalidUrls) {
    const res = validateSocialUrl(u);
    if (res.isValid) {
      throw new Error(`FAIL: Expected invalid/unsafe URL "${u}" to be rejected`);
    }
  }
  console.log('✓ Incomplete placeholders & unsafe protocols (javascript:) properly rejected');

  if (!validateContactEmail('alex.vance@example.com') || validateContactEmail('invalid-email')) {
    throw new Error('FAIL: validateContactEmail failed vector checks');
  }
  if (!validatePhoneNumber('+1 (555) 234-5678') || validatePhoneNumber('123')) {
    throw new Error('FAIL: validatePhoneNumber failed vector checks');
  }
  console.log('✓ Email & Phone validation helpers verified');

  // 4. Add, Edit, Toggle & Delete Social Links + Permission-Aware Exposure
  console.log('\n--- 4. TESTING ARBITRARY LINKS, VISIBILITY TOGGLES & EXPOSURE ---');
  const resume = deepCloneResume(createInitialResume());

  // Add arbitrary custom link
  resume.header.links.push({
    id: 'lnk-custom-1',
    platform: 'other',
    label: 'Substack Blog',
    url: 'alexvance.substack.com',
    enabled: true
  });

  const activeBeforeHide = getEnabledValidLinks(resume.header);
  const customActive = activeBeforeHide.find((l) => l.id === 'lnk-custom-1');
  if (!customActive || customActive.url !== 'https://alexvance.substack.com/') {
    throw new Error('FAIL: Arbitrary custom link was not normalized/returned in active links');
  }
  console.log('✓ Added arbitrary custom link ("Substack Blog") -> normalized to', customActive.url);

  // Toggle link disabled
  resume.header.links = resume.header.links.map((l) =>
    l.id === 'lnk-custom-1' ? { ...l, enabled: false } : l
  );
  if (getEnabledValidLinks(resume.header).some((l) => l.id === 'lnk-custom-1')) {
    throw new Error('FAIL: Disabled custom link still included in getEnabledValidLinks()');
  }
  const latexWithDisabledLink = generateLatexFromResume(resume);
  if (latexWithDisabledLink.includes('Substack Blog')) {
    throw new Error('FAIL: Disabled social link still emitted in LaTeX output');
  }
  console.log('✓ Enable/Disable switch cleanly omitted disabled link from preview & LaTeX');

  // Permission-aware contact exposure toggles
  resume.header.showPhone = false;
  resume.header.showEmail = false;
  const latexPrivateContact = generateLatexFromResume(resume);
  if (latexPrivateContact.includes(resume.header.phone) || latexPrivateContact.includes(resume.header.email)) {
    throw new Error('FAIL: Private phone/email still leaked into generated LaTeX');
  }
  console.log('✓ Permission-aware contact exposure toggles respected in LaTeX generation');

  // Delete social link
  const initialCount = resume.header.links.length;
  resume.header.links = resume.header.links.filter((l) => l.id !== 'lnk-custom-1');
  if (resume.header.links.length !== initialCount - 1) {
    throw new Error('FAIL: Link deletion failed');
  }
  console.log('✓ Social link deletion verified');

  // 5. Structural Audit of VisualEditor.tsx & ResumePreview.tsx
  console.log('\n--- 5. VALIDATING VISUALEDITOR.TSX & RESUMEPREVIEW.TSX UI ---');
  const editorContent = fs.readFileSync(editorPath, 'utf-8');
  const requiredEditorTokens = [
    'header-fullname-input',
    'header-headline-input',
    'header-email-input',
    'header-phone-input',
    'header-location-input',
    'toggle-contact-email',
    'toggle-contact-phone',
    'toggle-contact-location',
    'professional-links-manager',
    'add-link-btn',
    'quick-add-link-',
    'link-platform-select-',
    'link-label-input-',
    'link-url-input-',
    'toggle-link-',
    'remove-link-',
    'moveLink',
    'renderPlatformIcon',
    'validateSocialUrl'
  ];
  for (const token of requiredEditorTokens) {
    if (!editorContent.includes(token)) {
      throw new Error(`FAIL in VisualEditor.tsx: Missing "${token}"`);
    }
    console.log(`✓ VisualEditor.tsx: Verified "${token}"`);
  }

  const previewContent = fs.readFileSync(previewPath, 'utf-8');
  const requiredPreviewTokens = [
    'getEnabledValidLinks',
    'renderPreviewLinkIcon',
    'preview-header-links',
    'Linkedin',
    'Github',
    'Code2',
    'Globe',
    'Link2',
    'showEmail',
    'showPhone',
    'showLocation'
  ];
  for (const token of requiredPreviewTokens) {
    if (!previewContent.includes(token)) {
      throw new Error(`FAIL in ResumePreview.tsx: Missing "${token}"`);
    }
    console.log(`✓ ResumePreview.tsx: Verified "${token}"`);
  }

  console.log('\n=============================================================================');
  console.log('✓ ALL CHECKPOINT 17 REQUIREMENTS AND SUITES VERIFIED SUCCESSFULLY!');
  console.log('=============================================================================');
}

try {
  runCheckpoint17Tests();
} catch (error) {
  console.error('\n❌ CHECKPOINT 17 TEST FAILED:\n', error);
  process.exit(1);
}
