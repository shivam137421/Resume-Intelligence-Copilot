import type { ResumeData, HealthCheckResult, HealthCheckIssue } from '../../src/types/resume.js';

const WEAK_ACTION_PHRASES = [
  'worked on',
  'responsible for',
  'helped with',
  'assisted in',
  'handled',
  'did',
  'participated in'
];

const STRONG_ACTION_VERBS = [
  'Architected',
  'Engineered',
  'Deployed',
  'Optimized',
  'Spearheaded',
  'Implemented',
  'Reduced',
  'Accelerated'
];

export class HealthCheckService {
  /**
   * Run static ATS, grammar/verb, duplicate-skill, date, and metric diagnostic checks on ResumeData
   */
  public auditResume(resume: ResumeData): HealthCheckResult {
    const issues: HealthCheckIssue[] = [];

    // 1. Contact Header Checks
    if (!resume.header.email.trim()) {
      issues.push({
        id: 'hc-email-missing',
        severity: 'error',
        category: 'Formatting',
        message: 'Email address is missing in resume header.',
        section: 'Header',
        fixSuggestion: 'Add a valid professional email address in the Contact Editor.'
      });
    }

    if (!resume.header.phone.trim()) {
      issues.push({
        id: 'hc-phone-missing',
        severity: 'warning',
        category: 'Formatting',
        message: 'Phone number is missing in resume header.',
        section: 'Header',
        fixSuggestion: 'Include a reachable phone number for recruiter callbacks.'
      });
    }

    // 2. Duplicate Skills Detection
    const seenSkills = new Set<string>();
    const duplicateSkills = new Set<string>();
    resume.skills.forEach((cat) => {
      cat.skills.forEach((sk) => {
        const clean = sk.trim();
        const lower = clean.toLowerCase();
        if (!lower) return;
        if (seenSkills.has(lower)) {
          duplicateSkills.add(clean);
        } else {
          seenSkills.add(lower);
        }
      });
    });

    if (duplicateSkills.size > 0) {
      issues.push({
        id: 'hc-duplicate-skills',
        severity: 'warning',
        category: 'Duplicate Skills',
        message: `Duplicate skills detected across categories: ${Array.from(duplicateSkills).join(', ')}`,
        section: 'Skills',
        fixSuggestion: 'Click "Deduplicate Skills" to automatically remove repeated skill entries.'
      });
    }

    // 3. Experience Action Verb & Metric Checks
    const expBullets = resume.experience.flatMap((e) => e.bullets || []);
    let weakVerbCount = 0;
    let quantifiedCount = 0;

    expBullets.forEach((bullet) => {
      const lower = bullet.trim().toLowerCase();
      if (WEAK_ACTION_PHRASES.some((phrase) => lower.startsWith(phrase) || lower.includes(` ${phrase} `))) {
        weakVerbCount++;
      }
      if (/\b\d+(\.\d+)?%|\$\d+|\b\d+(x|ms|rps|qps|k|m)\b/i.test(bullet)) {
        quantifiedCount++;
      }
    });

    if (weakVerbCount > 0) {
      issues.push({
        id: 'hc-weak-verbs',
        severity: 'warning',
        category: 'Bullet Quality',
        message: `Found ${weakVerbCount} experience bullet(s) using weak/passive phrases (e.g. "worked on", "responsible for").`,
        section: 'Experience',
        fixSuggestion: `Replace with strong verbs such as: ${STRONG_ACTION_VERBS.slice(0, 5).join(', ')}.`
      });
    }

    if (expBullets.length > 0 && quantifiedCount === 0) {
      issues.push({
        id: 'hc-no-metrics',
        severity: 'info',
        category: 'Metrics',
        message: 'None of your work experience bullets currently quantify impact with numbers or percentages.',
        section: 'Experience',
        fixSuggestion: 'Add latency (ms), throughput (QPS), percentage, or cost savings figures.'
      });
    }

    // 4. Chronological Date Checks
    resume.experience.forEach((exp) => {
      if (!exp.startDate.trim()) {
        issues.push({
          id: `hc-date-start-${exp.id}`,
          severity: 'error',
          category: 'Dates',
          message: `Missing start date for ${exp.position || 'Role'} at ${exp.company || 'Company'}.`,
          section: 'Experience',
          fixSuggestion: 'Provide YYYY-MM start date for accurate ATS timeline parsing.'
        });
      }
      if (!exp.current && !exp.endDate.trim()) {
        issues.push({
          id: `hc-date-end-${exp.id}`,
          severity: 'warning',
          category: 'Dates',
          message: `Missing end date for past role at ${exp.company || 'Company'}.`,
          section: 'Experience',
          fixSuggestion: 'Specify end date (YYYY-MM) or mark the role as Current.'
        });
      }
    });

    // 5. Link Structure Check
    resume.header.links
      .filter((lnk) => lnk.enabled)
      .forEach((lnk) => {
        if (!/^https?:\/\//i.test((lnk.url || '').trim())) {
          issues.push({
            id: `hc-link-${lnk.id}`,
            severity: 'warning',
            category: 'Broken Links',
            message: `Profile link "${lnk.label || lnk.platform}" is missing https:// protocol.`,
            section: 'Header',
            fixSuggestion: 'Use full https:// URLs so clickable PDF/LaTeX links resolve safely.'
          });
        }
      });

    // 6. Summary Check
    const wordCount = resume.summary.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount === 0) {
      issues.push({
        id: 'hc-summary-empty',
        severity: 'warning',
        category: 'Formatting',
        message: 'Executive summary is empty.',
        section: 'Summary',
        fixSuggestion: 'Add a crisp 2–3 sentence summary highlighting your engineering stack and impact.'
      });
    } else if (wordCount > 120) {
      issues.push({
        id: 'hc-summary-long',
        severity: 'info',
        category: 'Formatting',
        message: `Summary is ${wordCount} words (>120 words recommended limit for ATS scanners).`,
        section: 'Summary',
        fixSuggestion: 'Condense your summary to 50–85 words.'
      });
    }

    const totalErrors = issues.filter((i) => i.severity === 'error').length;
    const totalWarnings = issues.filter((i) => i.severity === 'warning').length;
    const totalInfos = issues.filter((i) => i.severity === 'info').length;
    const overallHealthScore = Math.max(0, 100 - totalErrors * 20 - totalWarnings * 7 - totalInfos * 2);

    return {
      overallHealthScore,
      issues,
      totalErrors,
      totalWarnings,
      totalInfos
    };
  }
}

export const healthCheckService = new HealthCheckService();
