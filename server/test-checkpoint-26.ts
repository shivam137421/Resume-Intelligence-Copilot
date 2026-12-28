import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parserService } from '../server/services/parserService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint26Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 26: MULTI-SOURCE DOCUMENT UPLOAD & TEXT EXTRACTION TEST ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const parserPath = path.resolve(baseDir, 'server', 'services', 'parserService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');
  const apiClientPath = path.resolve(baseDir, 'src', 'services', 'apiClient.ts');

  for (const file of [
    { name: 'server/services/parserService.ts', path: parserPath },
    { name: 'server/routes/api.ts', path: routesPath },
    { name: 'src/services/apiClient.ts', path: apiClientPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 1. Test TXT extraction and deterministic heuristic structure parsing
  const sampleResumeText = [
    'Jordan Patel',
    'Senior Full Stack Engineer',
    'jordan.patel@example.com | +1 (415) 555-0192',
    'Experience — CloudScale Inc.',
    '- Architected React, TypeScript, and Node.js microservices reducing API latency by 42%.',
    '- Deployed PostgreSQL and Docker clusters across AWS regions.',
    'Education — B.S. in Computer Science, University of California'
  ].join('\r\n\r\n\r\n');

  const txtResult = parserService.extractFromText(Buffer.from(sampleResumeText, 'utf-8'));
  const cleaned = parserService.cleanText(txtResult.text);
  if (cleaned.includes('\r\n') || cleaned.includes('\n\n\n')) {
    throw new Error('FAIL: cleanText() did not normalize CRLF or excessive blank lines');
  }

  const parsed = parserService.heuristicParseResume(cleaned);
  if (
    parsed.header?.fullName !== 'Jordan Patel' ||
    parsed.header?.email !== 'jordan.patel@example.com' ||
    !parsed.skills?.[0]?.skills.includes('TypeScript') ||
    !parsed.experience?.[0]?.bullets.length
  ) {
    throw new Error('FAIL: heuristicParseResume() did not extract expected contact, skills, or bullets');
  }
  console.log('✓ ParserService: Verified text normalization and structured contact/skill/experience parsing');

  // 2. Verify corrupted PDF / DOCX error handling rejects cleanly
  let pdfFailedCleanly = false;
  try {
    await parserService.extractFromPdf(Buffer.from('not-a-valid-pdf-stream'));
  } catch (err: unknown) {
    pdfFailedCleanly = err instanceof Error && err.message.includes('Failed to parse PDF document');
  }
  if (!pdfFailedCleanly) {
    throw new Error('FAIL: Corrupted PDF buffer did not throw descriptive error');
  }

  let docxFailedCleanly = false;
  try {
    await parserService.extractFromDocx(Buffer.from('not-a-valid-docx-zip'));
  } catch (err: unknown) {
    docxFailedCleanly = err instanceof Error && err.message.includes('Failed to parse DOCX document');
  }
  if (!docxFailedCleanly) {
    throw new Error('FAIL: Corrupted DOCX buffer did not throw descriptive error');
  }
  console.log('✓ Error Handling: Verified corrupted PDF & DOCX buffers fail safely with clear errors');

  // 3. Verify API route and apiClient wiring
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (!routesSrc.includes("router.post('/extract'") || !routesSrc.includes('upload.single')) {
    throw new Error('FAIL: server/routes/api.ts missing multer /extract route');
  }
  const clientSrc = fs.readFileSync(apiClientPath, 'utf-8');
  if (!clientSrc.includes('extractedText') || !clientSrc.includes('/extract')) {
    throw new Error('FAIL: src/services/apiClient.ts missing /extract response typing');
  }
  console.log('✓ Route & Client Wiring: Verified POST /api/extract and apiClient.extractDocument()');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 26 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint26Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 26 VERIFICATION FAILED:', error);
    process.exit(1);
  });
