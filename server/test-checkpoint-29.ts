import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { profileScraperService } from '../server/services/profileScraperService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint29Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 29: CODING PROFILE SCRAPERS (LC, CF, CODECHEF, GFG) TEST ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const scraperPath = path.resolve(baseDir, 'server', 'services', 'profileScraperService.ts');
  if (!fs.existsSync(scraperPath)) {
    throw new Error('FAIL: Missing server/services/profileScraperService.ts');
  }
  console.log('✓ Verified file existence: server/services/profileScraperService.ts');

  // 1. Test Codeforces mapper with verified user statistics
  const cfMapped = profileScraperService.mapCodeforcesDataToProfile(
    'tourist',
    'https://codeforces.com/profile/tourist',
    {
      handle: 'tourist',
      firstName: 'Gennady',
      lastName: 'Korotkevich',
      rank: 'legendary grandmaster',
      rating: 3800,
      maxRating: 4009
    }
  );
  if (
    cfMapped.platform !== 'codeforces' ||
    cfMapped.fullName !== 'Gennady Korotkevich' ||
    cfMapped.stats?.rank !== 'legendary grandmaster' ||
    cfMapped.stats?.rating !== 3800
  ) {
    throw new Error('FAIL: mapCodeforcesDataToProfile did not preserve rank, rating & identity');
  }
  console.log('✓ Codeforces Mapper: Verified rank, rating & full name extraction');

  // 2. Verify no fabricated stats when API response is absent (offline fallback)
  const cfOffline = profileScraperService.mapCodeforcesDataToProfile(
    'tourist',
    'https://codeforces.com/profile/tourist',
    null
  );
  if (cfOffline.stats?.rating !== undefined || cfOffline.stats?.rank !== undefined) {
    throw new Error('FAIL: Offline fallback fabricated unearned rating or rank statistics');
  }
  console.log('✓ Integrity Check: Offline Codeforces fallback omits unearned ratings/ranks');

  // 3. Test LeetCode, Codeforces, CodeChef, GFG dispatchers
  const lc = await profileScraperService.extractProfile('https://leetcode.com/u/alexrivera/');
  const cf = await profileScraperService.extractProfile('https://codeforces.com/profile/tourist');
  const cc = await profileScraperService.extractProfile('https://www.codechef.com/users/alex_dev');
  const gfg = await profileScraperService.extractProfile('https://www.geeksforgeeks.org/user/alex_dev/');

  if (
    lc.platform !== 'leetcode' ||
    lc.username !== 'alexrivera' ||
    cf.platform !== 'codeforces' ||
    cf.username !== 'tourist' ||
    cc.platform !== 'codechef' ||
    cc.username !== 'alex_dev' ||
    gfg.platform !== 'gfg' ||
    gfg.username !== 'alex_dev'
  ) {
    throw new Error('FAIL: One or more competitive coding extractors returned incorrect platform/username');
  }
  console.log('✓ All 4 Coding Platforms: Verified LeetCode, Codeforces, CodeChef, and GFG extraction');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 29 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint29Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 29 VERIFICATION FAILED:', error);
    process.exit(1);
  });
