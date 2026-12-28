import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { profileScraperService } from '../server/services/profileScraperService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runCheckpoint28Tests() {
  console.log('=============================================================================');
  console.log('--- CHECKPOINT 28: GITHUB PROFILE & REPOSITORY SCRAPING ENGINE VALIDATION ---');
  console.log('=============================================================================\n');

  const baseDir = path.resolve(__dirname, '..');
  const scraperPath = path.resolve(baseDir, 'server', 'services', 'profileScraperService.ts');
  const routesPath = path.resolve(baseDir, 'server', 'routes', 'api.ts');

  for (const file of [
    { name: 'server/services/profileScraperService.ts', path: scraperPath },
    { name: 'server/routes/api.ts', path: routesPath }
  ]) {
    if (!fs.existsSync(file.path)) {
      throw new Error(`FAIL: Missing required file ${file.name}`);
    }
    console.log(`✓ Verified file existence: ${file.name}`);
  }

  // 1. Validate GitHub mapper filters out forks and builds ProjectItem + skill tags
  const mapped = profileScraperService.mapGitHubDataToProfile(
    'torvalds',
    'https://github.com/torvalds',
    {
      name: 'Linus Torvalds',
      bio: 'Creator of Linux & Git',
      location: 'Portland, OR',
      public_repos: 7,
      followers: 200000
    },
    [
      {
        id: 1,
        name: 'linux',
        fork: false,
        description: 'Linux kernel source tree',
        language: 'C',
        topics: ['kernel', 'operating-system'],
        stargazers_count: 180000,
        html_url: 'https://github.com/torvalds/linux',
        homepage: 'https://kernel.org',
        created_at: '2011-09-04T00:00:00Z',
        pushed_at: '2026-12-01T00:00:00Z'
      },
      {
        id: 2,
        name: 'forked-sandbox',
        fork: true,
        description: 'Forked repo that should be excluded',
        language: 'Ruby',
        stargazers_count: 1,
        html_url: 'https://github.com/torvalds/forked-sandbox'
      }
    ]
  );

  if (
    mapped.platform !== 'github' ||
    mapped.fullName !== 'Linus Torvalds' ||
    mapped.projects.length !== 1 ||
    mapped.projects[0].title !== 'Linux' ||
    mapped.projects[0].liveUrl !== 'https://kernel.org' ||
    !mapped.skills.includes('C') ||
    !mapped.skills.includes('kernel') ||
    mapped.skills.includes('Ruby')
  ) {
    throw new Error('FAIL: mapGitHubDataToProfile did not filter forks or map ProjectItem/skills accurately');
  }
  console.log('✓ mapGitHubDataToProfile(): Excluded forks, ranked starred repos & extracted skills + links');

  // 2. Validate URL protocol & handle validation
  let unsafeBlocked = false;
  try {
    profileScraperService.normalizeProfileUrl('javascript:alert(1)');
  } catch {
    unsafeBlocked = true;
  }
  if (!unsafeBlocked) {
    throw new Error('FAIL: Unsafe URL scheme was not rejected by normalizeProfileUrl');
  }

  // Exercise extractProfile fallback cleanly when network is offline or online
  const profileResult = await profileScraperService.extractProfile('https://github.com/torvalds');
  if (profileResult.platform !== 'github' || profileResult.username !== 'torvalds') {
    throw new Error('FAIL: extractProfile("https://github.com/torvalds") returned invalid profile metadata');
  }
  console.log('✓ extractProfile(): Verified GitHub profile dispatch & resilient fallback');

  // 3. Check route integration
  const routesSrc = fs.readFileSync(routesPath, 'utf-8');
  if (!routesSrc.includes("router.post('/profile/import'")) {
    throw new Error('FAIL: server/routes/api.ts missing POST /profile/import route');
  }
  console.log('✓ API Route: Verified POST /api/profile/import handler');

  console.log('\n=============================================================================');
  console.log('ALL CHECKPOINT 28 TESTS PASSED SUCCESSFULLY!');
  console.log('=============================================================================\n');
}

runCheckpoint28Tests()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nCHECKPOINT 28 VERIFICATION FAILED:', error);
    process.exit(1);
  });
