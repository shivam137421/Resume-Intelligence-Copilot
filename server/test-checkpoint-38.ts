import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { linkValidatorService } from '../server/services/linkValidatorService.js';
import { createInitialResume, deepCloneResume } from '../src/utils/defaultResume.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint38Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 38: PRODUCTION PDF EXPORT & LINK VALIDATOR VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const exportModalPath = path.resolve(baseDir, 'src', 'components', 'workspace', 'ExportModal.tsx');
  const validatorPath = path.resolve(baseDir, 'server', 'services', 'linkValidatorService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const navbarPath = path.resolve(baseDir, 'src', 'components', 'layout', 'Navbar.tsx');

  for (const file of [
    { name: 'src/components/workspace/ExportModal.tsx', path: exportModalPath },
    { name: 'server/services/linkValidatorService.ts', path: validatorPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/components/layout/Navbar.tsx', path: navbarPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // Test valid links & malformed/unsafe link rejection
  const resume = deepCloneResume(createInitialResume());
  const cleanReports = await linkValidatorService.validateLinks(resume);
  if (cleanReports.length === 0 || cleanReports.some((r) => !r.isValid)) {
    throw new Error('FAIL: Initial sample resume links failed link validation');
  }

  resume.projects[0].liveUrl = 'javascript:alert(1)';
  resume.certifications.push({
    id: 'cert-bad',
    name: 'Test Cert',
    issuer: 'Org',
    date: '2025-01',
    credentialUrl: 'not-a-valid-url'
  });

  const mixedReports = await linkValidatorService.validateLinks(resume);
  const invalidReports = mixedReports.filter((r) => !r.isValid);
  if (invalidReports.length !== 2) {
    throw new Error(`FAIL: Expected 2 invalid link reports, got ${invalidReports.length}`);
  }
  console.log('✓ LinkValidatorService: Verified valid URLs pass while unsafe/malformed URLs are flagged');

  const exportSrc = fs.readFileSync(exportModalPath, 'utf-8');
  const navbarSrc = fs.readFileSync(navbarPath, 'utf-8');
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');

  if (/:\s*any\b/.test(exportSrc)) {
    throw new Error('FAIL: ExportModal.tsx contains forbidden ": any" type');
  }
  for (const token of [
    'html2canvas',
    'jsPDF',
    'export-document-modal',
    'export-run-link-check-btn',
    'export-download-pdf-btn',
    'export-download-tex-btn'
  ]) {
    if (!exportSrc.includes(token)) {
      throw new Error(`FAIL: ExportModal.tsx missing token: "${token}"`);
    }
  }
  if (!navbarSrc.includes('<ExportModal') || !routesSrc.includes("router.post('/validate-links'")) {
    throw new Error('FAIL: Navbar.tsx or api.ts missing ExportModal / validate-links wiring');
  }
  console.log('✓ ExportModal, Navbar & API: Verified pre-export link check, PDF download & .tex export');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 38 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint38Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 38 VERIFICATION FAILED:', error);
    process.exit(1);
  });
