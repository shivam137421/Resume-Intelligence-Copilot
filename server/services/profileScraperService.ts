import type { ProjectItem } from '../../src/types/resume.js';

export type ProfilePlatform =
  | 'github'
  | 'leetcode'
  | 'codeforces'
  | 'codechef'
  | 'gfg'
  | 'linkedin'
  | 'portfolio'
  | 'other';

export interface ExtractedProfileData {
  platform: ProfilePlatform;
  username?: string;
  fullName?: string;
  headline?: string;
  bio?: string;
  location?: string;
  avatarUrl?: string;
  skills: string[];
  projects: ProjectItem[];
  stats?: Record<string, string | number>;
  rawUrl: string;
}

interface GitHubUserResponse {
  name?: string;
  bio?: string;
  location?: string;
  avatar_url?: string;
  public_repos?: number;
  followers?: number;
}

interface GitHubRepoResponse {
  id?: number;
  name: string;
  fork?: boolean;
  description?: string | null;
  language?: string | null;
  topics?: string[];
  stargazers_count?: number;
  html_url?: string;
  homepage?: string | null;
  created_at?: string;
  pushed_at?: string;
}

interface CodeforcesUserResponse {
  handle?: string;
  firstName?: string;
  lastName?: string;
  rank?: string;
  rating?: number;
  maxRating?: number;
}

export class ProfileScraperService {
  /**
   * Validate and normalize an external profile URL while rejecting unsafe schemes and internal SSRF targets
   */
  public normalizeProfileUrl(rawUrl: string): URL {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) {
      throw new Error('Missing profile URL');
    }
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
      throw new Error('Unsafe URL scheme is not allowed');
    }
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Only HTTP/HTTPS profile URLs are supported');
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('169.254.') ||
      host.startsWith('192.168.') ||
      !host.includes('.')
    ) {
      throw new Error('Internal or invalid hostnames are blocked for security');
    }
    return parsed;
  }

  /**
   * Transform raw GitHub REST API user + repository payloads into structured resume skills & ProjectItems
   */
  public mapGitHubDataToProfile(
    username: string,
    rawUrl: string,
    userData: GitHubUserResponse | null,
    repos: GitHubRepoResponse[]
  ): ExtractedProfileData {
    const extractedSkills = new Set<string>();
    const nonForks = repos
      .filter((r) => !r.fork)
      .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
      .slice(0, 6);

    const extractedProjects: ProjectItem[] = nonForks.map((repo) => {
      const techList: string[] = [];
      if (repo.language) {
        techList.push(repo.language);
        extractedSkills.add(repo.language);
      }
      if (Array.isArray(repo.topics)) {
        repo.topics.forEach((topic) => {
          const cleanTopic = topic.trim();
          if (cleanTopic && !techList.includes(cleanTopic)) {
            techList.push(cleanTopic);
            extractedSkills.add(cleanTopic);
          }
        });
      }

      const bullets: string[] = [];
      if (repo.description) {
        bullets.push(repo.description);
      }
      if ((repo.stargazers_count || 0) > 0) {
        bullets.push(`Earned ${repo.stargazers_count} GitHub stars across open-source development.`);
      }
      if (bullets.length === 0) {
        bullets.push('Developed and maintained public repository source code on GitHub.');
      }

      const formattedTitle = repo.name
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

      return {
        id: `proj-gh-${repo.id ?? Date.now()}-${repo.name}`,
        title: formattedTitle,
        description:
          repo.description || `Open source software project built with ${techList.join(', ') || 'GitHub workflows'}.`,
        technologies: techList.length > 0 ? techList : ['Git', 'Open Source'],
        bullets,
        githubUrl: repo.html_url || `https://github.com/${username}/${repo.name}`,
        liveUrl: repo.homepage && /^https?:\/\//i.test(repo.homepage) ? repo.homepage : undefined,
        startDate: repo.created_at ? repo.created_at.slice(0, 7) : undefined,
        endDate: repo.pushed_at ? repo.pushed_at.slice(0, 7) : undefined
      };
    });

    return {
      platform: 'github',
      username,
      fullName: userData?.name || username,
      bio: userData?.bio || '',
      location: userData?.location || '',
      avatarUrl: userData?.avatar_url || '',
      skills: Array.from(extractedSkills),
      projects: extractedProjects,
      stats: {
        publicRepos: userData?.public_repos ?? nonForks.length,
        followers: userData?.followers ?? 0
      },
      rawUrl
    };
  }

  /**
   * Checkpoint 28 & 29: Main profile intelligence dispatcher (GitHub, LeetCode, Codeforces, CodeChef, GFG)
   */
  public async extractProfile(url: string): Promise<ExtractedProfileData> {
    const parsed = this.normalizeProfileUrl(url);
    const hostname = parsed.hostname.toLowerCase();

    if (hostname === 'github.com' || hostname.endsWith('.github.com')) {
      return this.extractGitHub(parsed);
    }
    if (hostname.includes('leetcode.com')) {
      return this.extractLeetCode(parsed);
    }
    if (hostname.includes('codeforces.com')) {
      return this.extractCodeforces(parsed);
    }
    if (hostname.includes('codechef.com')) {
      return this.extractCodeChef(parsed);
    }
    if (hostname.includes('geeksforgeeks.org')) {
      return this.extractGFG(parsed);
    }

    return {
      platform: 'portfolio',
      fullName: 'External Portfolio Profile',
      skills: ['Web Development', 'Software Engineering'],
      projects: [],
      rawUrl: parsed.toString()
    };
  }

  /**
   * Map Codeforces API user payload cleanly without inventing unearned metrics
   */
  public mapCodeforcesDataToProfile(
    handle: string,
    rawUrl: string,
    user: CodeforcesUserResponse | null
  ): ExtractedProfileData {
    const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || handle : handle;
    const stats: Record<string, string | number> = { handle };
    if (user?.rank) stats.rank = user.rank;
    if (typeof user?.rating === 'number') stats.rating = user.rating;
    if (typeof user?.maxRating === 'number') stats.maxRating = user.maxRating;

    return {
      platform: 'codeforces',
      username: handle,
      fullName,
      headline: user?.rank ? `Codeforces ${user.rank}` : 'Competitive Programmer (Codeforces)',
      skills: ['Competitive Programming', 'Graph Theory', 'Dynamic Programming', 'Combinatorics', 'C++'],
      projects: [],
      stats,
      rawUrl
    };
  }

  private extractLeetCode(url: URL): ExtractedProfileData {
    const pathParts = url.pathname.split('/').filter(Boolean);
    const username = pathParts[0] === 'u' ? pathParts[1] : pathParts[0];
    if (!username) {
      throw new Error('Invalid LeetCode profile URL: missing handle');
    }
    return {
      platform: 'leetcode',
      username,
      fullName: username,
      headline: 'Algorithmic Problem Solving (LeetCode)',
      skills: [
        'Data Structures & Algorithms',
        'Dynamic Programming',
        'Trees & Graphs',
        'Time & Space Complexity Optimization'
      ],
      projects: [],
      stats: { platform: 'LeetCode', handle: username },
      rawUrl: url.toString()
    };
  }

  private async extractCodeforces(url: URL): Promise<ExtractedProfileData> {
    const pathParts = url.pathname.split('/').filter(Boolean);
    const handle = pathParts[pathParts.length - 1] || '';
    if (!handle || handle === 'profile') {
      throw new Error('Invalid Codeforces profile URL: missing handle');
    }

    try {
      const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
      const payload = res.ok ? ((await res.json()) as { status?: string; result?: CodeforcesUserResponse[] }) : null;
      const user = payload?.status === 'OK' ? payload.result?.[0] ?? null : null;
      return this.mapCodeforcesDataToProfile(handle, url.toString(), user);
    } catch {
      return this.mapCodeforcesDataToProfile(handle, url.toString(), null);
    }
  }

  private extractCodeChef(url: URL): ExtractedProfileData {
    const pathParts = url.pathname.split('/').filter(Boolean);
    const username = pathParts[0] === 'users' ? pathParts[1] : pathParts[pathParts.length - 1];
    if (!username) {
      throw new Error('Invalid CodeChef profile URL: missing handle');
    }
    return {
      platform: 'codechef',
      username,
      fullName: username,
      headline: 'Competitive Programmer (CodeChef)',
      skills: ['Algorithms', 'Data Structures', 'Competitive Programming', 'C++', 'Python'],
      projects: [],
      stats: { platform: 'CodeChef', handle: username },
      rawUrl: url.toString()
    };
  }

  private extractGFG(url: URL): ExtractedProfileData {
    const pathParts = url.pathname.split('/').filter(Boolean);
    const username = pathParts[0] === 'user' ? pathParts[1] : pathParts[pathParts.length - 1];
    if (!username) {
      throw new Error('Invalid GeeksforGeeks profile URL: missing handle');
    }
    return {
      platform: 'gfg',
      username,
      fullName: username,
      headline: 'CS Fundamentals & DSA (GeeksforGeeks)',
      skills: ['Data Structures', 'Algorithms', 'Computer Science Fundamentals', 'Problem Solving'],
      projects: [],
      stats: { platform: 'GeeksforGeeks', handle: username },
      rawUrl: url.toString()
    };
  }

  /**
   * Fetch GitHub user profile and non-forked repositories via GitHub REST API
   */
  private async extractGitHub(url: URL): Promise<ExtractedProfileData> {
    const pathParts = url.pathname.split('/').filter(Boolean);
    const username = pathParts[0] || '';
    if (!username) {
      throw new Error('Invalid GitHub profile URL: missing username');
    }

    try {
      const headers = { 'User-Agent': 'ResumeSync-Copilot/1.0', Accept: 'application/vnd.github+json' };
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=20`, {
          headers
        })
      ]);

      const userData = userRes.ok ? ((await userRes.json()) as GitHubUserResponse) : null;
      const repos = reposRes.ok ? ((await reposRes.json()) as GitHubRepoResponse[]) : [];

      return this.mapGitHubDataToProfile(username, url.toString(), userData, Array.isArray(repos) ? repos : []);
    } catch {
      return {
        platform: 'github',
        username,
        fullName: username,
        skills: ['Git', 'GitHub', 'Open Source'],
        projects: [],
        stats: { publicRepos: 0, followers: 0 },
        rawUrl: url.toString()
      };
    }
  }
}

export const profileScraperService = new ProfileScraperService();
