import type {
  ResumeData,
  ScoreBreakdown,
  ScoreCategory,
  ActionableSuggestion
} from '../../src/types/resume.js';

const TECH_KEYWORD_LEXICON = [
  'typescript',
  'javascript',
  'react',
  'next.js',
  'node.js',
  'express',
  'python',
  'go',
  'rust',
  'java',
  'c++',
  'sql',
  'postgresql',
  'supabase',
  'mongodb',
  'redis',
  'docker',
  'kubernetes',
  'aws',
  'gcp',
  'rest',
  'graphql',
  'ci/cd',
  'microservices',
  'system design',
  'testing'
];

export class ScoringService {
  /**
   * Deterministic weighted multi-factor ATS scoring engine evaluating a resume against an optional JD
   */
  public calculateScore(resume: ResumeData, jdText: string = ''): ScoreBreakdown {
    const cleanJd = (jdText || '').toLowerCase();

    const allSkills = resume.skills
      .filter((cat) => cat.enabled !== false)
      .flatMap((cat) => cat.skills);

    const resumeText = [
      resume.header.fullName,
      resume.header.headline || '',
      resume.summary,
      ...allSkills,
      ...resume.experience.flatMap((e) => [e.company, e.position, ...e.bullets]),
      ...resume.education.flatMap((ed) => [ed.institution, ed.degree, ed.fieldOfStudy]),
      ...resume.projects.flatMap((p) => [p.title, p.description, ...p.bullets, ...p.technologies]),
      ...resume.certifications.flatMap((c) => [c.name, c.issuer])
    ]
      .join(' ')
      .toLowerCase();

    // Derive target keywords truthfully from JD when provided
    const jdTechKeywords = TECH_KEYWORD_LEXICON.filter((term) => cleanJd.includes(term));
    const jdGeneralWords = (cleanJd.match(/\b[a-z]{4,}\b/g) || []).filter(
      (w) =>
        ![
          'with',
          'that',
          'this',
          'have',
          'will',
          'your',
          'from',
          'about',
          'team',
          'work',
          'years',
          'experience',
          'required',
          'preferred',
          'strong',
          'ability'
        ].includes(w)
    );

    const wordFreq: Record<string, number> = {};
    jdGeneralWords.forEach((w) => {
      wordFreq[w] = (wordFreq[w] || 0) + 1;
    });
    const topGeneralWords = Object.keys(wordFreq)
      .sort((a, b) => wordFreq[b] - wordFreq[a])
      .slice(0, Math.max(0, 14 - jdTechKeywords.length));

    const targetKeywords =
      cleanJd.trim().length > 20
        ? Array.from(new Set([...jdTechKeywords, ...topGeneralWords]))
        : TECH_KEYWORD_LEXICON.slice(0, 14);

    const matchingSkills: string[] = [];
    const missingSkills: string[] = [];

    targetKeywords.forEach((kw) => {
      if (resumeText.includes(kw)) {
        matchingSkills.push(kw);
      } else {
        missingSkills.push(kw);
      }
    });

    // 1. Keyword Match
    const kwScore =
      targetKeywords.length > 0 ? Math.round((matchingSkills.length / targetKeywords.length) * 100) : 0;

    // 2. Skill Coverage Density (target 12+ skills for 100)
    const skillCount = allSkills.length;
    const skillScore = Math.min(100, Math.round((skillCount / 12) * 100));

    // 3. Experience Detail
    const totalBullets = resume.experience.reduce((acc, e) => acc + (e.bullets?.length || 0), 0);
    const expScore =
      resume.experience.length === 0 ? 0 : Math.min(100, Math.round((totalBullets / 6) * 100));

    // 4. Project Relevance & Technical Proof
    const projectCount = resume.projects.length;
    const projectScore = Math.min(100, Math.round((projectCount / 3) * 100));

    // 5. Formatting & Contact Completeness
    let formatScore = 30;
    if (resume.header.fullName.trim()) formatScore += 25;
    if (resume.header.email.trim()) formatScore += 25;
    if (resume.summary.trim()) formatScore += 20;

    // 6. ATS Scannability
    let atsScore = 25;
    if (resume.experience.length > 0) atsScore += 25;
    if (resume.education.length > 0) atsScore += 25;
    if (allSkills.length > 0) atsScore += 25;

    // 7. Readability & Executive Conciseness
    const summaryWords = resume.summary.trim().split(/\s+/).filter(Boolean).length;
    const readabilityScore =
      summaryWords >= 20 && summaryWords <= 85 ? 95 : summaryWords > 0 ? 75 : 40;

    // 8. Quantifiable Content Quality
    const metricsMatches = resumeText.match(/\b\d+(\.\d+)?%|\$\d+[\dkKmMbB]*|\b\d+(x|ms|rps|qps|k|m)\b/gi) || [];
    const metricsCount = metricsMatches.length;
    const contentScore = Math.min(100, Math.round((metricsCount / 5) * 100));

    // 9. Missing Requirement Penalty Alignment
    const missingReqScore =
      targetKeywords.length > 0
        ? Math.max(0, Math.round(100 - (missingSkills.length / targetKeywords.length) * 100))
        : 100;

    const categories: ScoreBreakdown['categories'] = {
      keywordMatch: {
        name: 'Keyword Match',
        score: kwScore,
        maxScore: 100,
        weight: 0.2,
        explanation: `Matched ${matchingSkills.length} of ${targetKeywords.length} target keywords.`
      },
      skillCoverage: {
        name: 'Skill Density',
        score: skillScore,
        maxScore: 100,
        weight: 0.15,
        explanation: `Listed ${skillCount} categorized technical skills.`
      },
      experienceRelevance: {
        name: 'Experience Impact',
        score: expScore,
        maxScore: 100,
        weight: 0.15,
        explanation: `Document includes ${totalBullets} work experience bullets across ${resume.experience.length} roles.`
      },
      projectRelevance: {
        name: 'Project Evidence',
        score: projectScore,
        maxScore: 100,
        weight: 0.1,
        explanation: `Includes ${projectCount} technical project case studies.`
      },
      formatting: {
        name: 'Contact & Header',
        score: formatScore,
        maxScore: 100,
        weight: 0.1,
        explanation: 'Evaluates contact header completeness and summary presence.'
      },
      atsCompatibility: {
        name: 'ATS Compatibility',
        score: atsScore,
        maxScore: 100,
        weight: 0.1,
        explanation: 'Evaluates core section completeness in single-column parser structure.'
      },
      readability: {
        name: 'Summary Readability',
        score: readabilityScore,
        maxScore: 100,
        weight: 0.05,
        explanation: `Executive summary is ${summaryWords} words (ideal range: 20–85 words).`
      },
      contentQuality: {
        name: 'Quantifiable Metrics',
        score: contentScore,
        maxScore: 100,
        weight: 0.1,
        explanation: `Detected ${metricsCount} quantified metrics (%, $, ms, throughput scale).`
      },
      missingRequirements: {
        name: 'Requirement Alignment',
        score: missingReqScore,
        maxScore: 100,
        weight: 0.05,
        explanation: `${missingSkills.length} target keywords missing from active resume.`
      }
    };

    let weightedSum = 0;
    Object.values(categories).forEach((cat: ScoreCategory) => {
      weightedSum += cat.score * cat.weight;
    });
    const overallScore = Math.max(0, Math.min(100, Math.round(weightedSum)));

    const suggestions: ActionableSuggestion[] = [];
    if (metricsCount < 3) {
      suggestions.push({
        id: 'sug-metrics',
        section: 'Experience',
        issue: 'Low density of quantified impact metrics',
        recommendation: 'Include concrete metrics (%, latency ms, throughput, or revenue impact) in role bullets.',
        impact: 'high'
      });
    }
    if (missingSkills.length > 0) {
      suggestions.push({
        id: 'sug-skills',
        section: 'Skills',
        issue: `Unmatched role keywords: ${missingSkills.slice(0, 4).join(', ')}`,
        recommendation: 'Add verified skills from this list if you have production or project experience with them.',
        impact: 'high'
      });
    }
    if (summaryWords < 20) {
      suggestions.push({
        id: 'sug-summary',
        section: 'Summary',
        issue: 'Executive summary is missing or too brief',
        recommendation: 'Add a focused 2–3 sentence summary covering domain expertise and flagship achievements.',
        impact: 'medium'
      });
    }

    return {
      overallScore,
      categories,
      matchingSkills,
      missingSkills,
      actionableSuggestions: suggestions
    };
  }
}

export const scoringService = new ScoringService();
