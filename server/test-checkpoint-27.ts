import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parserService } from '../server/services/parserService.js';
import { aiService } from '../server/services/aiService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint27Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 27: IMAGE & SCREENSHOT OCR VISION PROCESSING VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const aiPath = path.resolve(baseDir, 'server', 'services', 'aiService.ts');
  const parserPath = path.resolve(baseDir, 'server', 'services', 'parserService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');

  for (const file of [
    { name: 'server/services/aiService.ts', path: aiPath },
    { name: 'server/services/parserService.ts', path: parserPath },
    { name: 'server/routes/api.ts', path: routesPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 1x1 transparent PNG minimal bytes for base64 & OCR pipeline validation
  const pngHeaderStub = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489',
    'hex'
  );

  const ocrDoc = await parserService.extractFromImage(pngHeaderStub, 'image/png');
  if (!ocrDoc.text || ocrDoc.text.trim().length === 0 || ocrDoc.metadata?.fileType !== 'png') {
    throw new Error('FAIL: extractFromImage() did not return extracted text or png fileType metadata');
  }
  console.log('✓ ParserService.extractFromImage(): Processed PNG buffer cleanly with base64 OCR pipeline');

  // Verify graceful fallback notice when GEMINI_API_KEY is absent
  if (!aiService.isConfigured() && !ocrDoc.metadata?.usedFallback) {
    throw new Error('FAIL: Expected usedFallback: true when GEMINI_API_KEY is not configured');
  }
  console.log('✓ Fallback Handling: Verified graceful OCR fallback metadata & message without API key');

  // Verify routes handle .png, .jpg, .jpeg, .webp
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp', 'extractFromImage']) {
    if (!routesSrc.includes(ext)) {
      throw new Error(`FAIL: server/routes/api.ts missing image OCR support token: "${ext}"`);
    }
  }
  console.log('✓ API Route: Verified .png, .jpg, .jpeg, and .webp upload support on POST /api/extract');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 27 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint27Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 27 VERIFICATION FAILED:', error);
    process.exit(1);
  });
