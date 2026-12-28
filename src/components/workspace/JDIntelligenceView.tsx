import React, { useState, useMemo } from 'react';
import {
  Target,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Plus,
  Check,
  Briefcase,
  GitCompare,
  GraduationCap,
  Clock
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import { apiClient, AnalyzeJdClientResponse } from '../../services/apiClient';
import { JobDescription, ResumeData } from '../../types/resume';
import { deepCloneResume } from '../../utils/defaultResume';

/**
 * Compute truthful overlap & gaps between extracted JD skills and current resume text/skills
 */
export const computeJdSkillGap = (
  resume: ResumeData,
  requiredSkills: string[],
  preferredSkills: string[]
): { matchingSkills: string[]; missingRequired: string[]; missingPreferred: string[] } => {
  const resumeCorpus = [
    resume.summary,
    ...resume.skills.flatMap((c) => c.skills),
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.projects.flatMap((p) => [...p.technologies, ...p.bullets])
  ]
    .join(' ')
    .toLowerCase();

  const matches = new Set<string>();
  const missingRequired: string[] = [];
  const missingPreferred: string[] = [];

  for (const sk of requiredSkills) {
    if (resumeCorpus.includes(sk.toLowerCase())) {
      matches.add(sk);
    } else {
      missingRequired.push(sk);
    }
  }
  for (const sk of preferredSkills) {
    if (resumeCorpus.includes(sk.toLowerCase())) {
      matches.add(sk);
    } else {
      missingPreferred.push(sk);
    }
  }

  return {
    matchingSkills: Array.from(matches),
    missingRequired,
    missingPreferred
  };
};

const runLocalJdFallback = (jdText: string): AnalyzeJdClientResponse['extracted'] => {
  const lower = jdText.toLowerCase();
  const catalog = [
    'TypeScript',
    'JavaScript',
    'React',
    'Next.js',
    'Node.js',
    'Express',
    'Python',
    'Go',
    'Rust',
    'Java',
    'PostgreSQL',
    'Supabase',
    'MongoDB',
    'Redis',
    'Docker',
    'Kubernetes',
    'AWS',
    'GraphQL',
    'REST API',
    'Microservices',
    'CI/CD'
  ];
  const found = catalog.filter((s) => lower.includes(s.toLowerCase()));
  const lines = jdText.split('\n').map((l) => l.trim()).filter(Boolean);
  const responsibilities = lines
    .filter((l) => /^[-*•]\s+/.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, '').trim())
    .slice(0, 5);

  const splitIdx = Math.max(1, Math.ceil(found.length * 0.7));
  return {
    title: lines[0]?.slice(0, 60) || 'Software Engineer',
    seniority: /staff|principal/i.test(lower)
      ? 'Staff / Principal'
      : /senior|sr\./i.test(lower)
      ? 'Senior'
      : /junior|entry/i.test(lower)
      ? 'Entry-Level'
      : 'Mid-Level',
    requiredSkills: found.slice(0, splitIdx),
    preferredSkills: found.slice(splitIdx),
    responsibilities:
      responsibilities.length > 0 ? responsibilities : ['Architect scalable web applications and backend APIs.'],
    keyTerms: found
  };
};

export const JDIntelligenceView: React.FC = () => {
  const {
    resume,
    setResume,
    activeJd,
    setActiveJd,
    scoreReport,
    recalculateScore,
    setActiveTab,
    jobHistory,
    addJobApplication
  } = useResume();

  const [jdInput, setJdInput] = useState(activeJd?.rawText || '');
  const [roleTitle, setRoleTitle] = useState(activeJd?.title || '');
  const [company, setCompany] = useState(activeJd?.company || '');
  const [analyzing, setAnalyzing] = useState(false);
  const [addedSkills, setAddedSkills] = useState<string[]>([]);

  const handleAnalyze = async () => {
    if (!jdInput.trim() || analyzing) return;
    setAnalyzing(true);

    try {
      let extracted: AnalyzeJdClientResponse['extracted'];
      try {
        const res = await apiClient.analyzeJd(jdInput);
        extracted = res.extracted;
      } catch {
        extracted = runLocalJdFallback(jdInput);
      }

      const finalTitle = roleTitle.trim() || extracted.title || 'Target Role';
      const finalCompany = company.trim() || 'Target Company';
      const newJd: JobDescription = {
        id: `jd-${Date.now()}`,
        title: finalTitle,
        company: finalCompany,
        rawText: jdInput,
        extractedRequirements: {
          requiredSkills: extracted.requiredSkills || [],
          preferredSkills: extracted.preferredSkills || [],
          responsibilities: extracted.responsibilities || [],
          seniority: extracted.seniority || 'Mid-Level',
          keyTerms: extracted.keyTerms || [],
          educationRequirements: extracted.educationRequirements
        },
        createdAt: new Date().toISOString()
      };

      setActiveJd(newJd);
      localStorage.setItem('ai_resume_active_jd', JSON.stringify(newJd));
      await recalculateScore(jdInput);

      const gap = computeJdSkillGap(
        resume,
        newJd.extractedRequirements?.requiredSkills || [],
        newJd.extractedRequirements?.preferredSkills || []
      );
      const totalExtracted =
        (newJd.extractedRequirements?.requiredSkills.length || 0) +
        (newJd.extractedRequirements?.preferredSkills.length || 0);
      const computedPct =
        totalExtracted > 0 ? Math.round((gap.matchingSkills.length / totalExtracted) * 100) : 85;

      addJobApplication({
        companyName: finalCompany,
        roleTitle: finalTitle,
        jobDescriptionText: jdInput.slice(0, 500),
        resumeVersionId: resume.id,
        matchScore: scoreReport?.overallScore || computedPct,
        appliedDate: new Date().toISOString()
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddMissingSkill = (skill: string) => {
    const updated = deepCloneResume(resume);
    if (updated.skills.length > 0) {
      const targetCat = updated.skills[0];
      if (!targetCat.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
        targetCat.skills.push(skill);
      }
    } else {
      updated.skills.push({
        id: `sk-${Date.now()}`,
        category: 'Technical Skills',
        skills: [skill],
        enabled: true
      });
    }
    updated.updatedAt = new Date().toISOString();
    setResume(updated);
    setAddedSkills((prev) => [...prev, skill]);
    void recalculateScore();
  };

  const extractedReqs = activeJd?.extractedRequirements;
  const skillGap = useMemo(() => {
    if (!extractedReqs) {
      return { matchingSkills: [], missingRequired: [], missingPreferred: [] };
    }
    return computeJdSkillGap(resume, extractedReqs.requiredSkills, extractedReqs.preferredSkills);
  }, [resume, extractedReqs]);

  const missingAll = Array.from(new Set([...skillGap.missingRequired, ...skillGap.missingPreferred]));

  return (
    <div id="jd-intelligence-view" className="flex-1 overflow-y-auto space-y-6 text-slate-100 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-rose-400" />
            <span>Job Description Intelligence & Requirement Extractor</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Extract required skills, seniority, and responsibilities without hallucinating unverified candidate matches.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('diff')}
          className="px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all flex items-center gap-1.5 self-start"
        >
          <GitCompare className="w-3.5 h-3.5" />
          <span>Review AI Changes</span>
        </button>
      </div>

      {/* Role Input Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-brand-400" />
            <span>Target Position Details</span>
          </h2>
          {extractedReqs?.seniority && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              Seniority: {extractedReqs.seniority}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Role Title</label>
            <input
              type="text"
              id="jd-role-input"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Senior Full Stack Software Engineer"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Company / Organization</label>
            <input
              type="text"
              id="jd-company-input"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Stripe, Google"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-slate-400 text-xs mb-1">Job Description Text</label>
          <textarea
            id="jd-raw-textarea"
            rows={5}
            value={jdInput}
            onChange={(e) => setJdInput(e.target.value)}
            placeholder="Paste target job description requirements, preferred technologies, and responsibilities..."
            className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white leading-relaxed focus:outline-none focus:border-brand-500"
          />
        </div>

        <button
          type="button"
          id="jd-analyze-btn"
          onClick={() => void handleAnalyze()}
          disabled={!jdInput.trim() || analyzing}
          className="px-5 py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center space-x-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>{analyzing ? 'Extracting Requirements...' : 'Analyze Job Description'}</span>
        </button>
      </div>

      {/* Extracted Requirements & Truthful Skill Gap Matrix */}
      {extractedReqs && (
        <div className="space-y-5" id="jd-analysis-results">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Matched Skills */}
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
              <h3 className="font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Matches in Resume ({skillGap.matchingSkills.length})</span>
              </h3>
              {skillGap.matchingSkills.length === 0 ? (
                <p className="text-slate-400 italic">No overlapping JD skills detected in your current resume yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {skillGap.matchingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-medium"
                    >
                      ✓ {sk}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Missing / Unmatched Requirements */}
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
              <h3 className="font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>Missing Requirements ({missingAll.length})</span>
              </h3>
              {missingAll.length === 0 ? (
                <p className="text-emerald-300">All extracted JD skills appear in your resume!</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {missingAll.map((sk) => {
                    const isAdded = addedSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddMissingSkill(sk)}
                        className={`px-2 py-1 rounded-md font-medium border flex items-center gap-1 transition-all ${
                          isAdded
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 opacity-75'
                            : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                        }`}
                      >
                        {isAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{sk}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Responsibilities & Education Requirements */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Extracted Responsibilities & Key Criteria</h3>
              {extractedReqs.educationRequirements && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-[11px]">
                  <GraduationCap className="w-3.5 h-3.5 text-brand-400" />
                  {extractedReqs.educationRequirements}
                </span>
              )}
            </div>
            <ul className="list-disc list-outside ml-4 space-y-1.5 text-slate-300">
              {extractedReqs.responsibilities.map((resp, idx) => (
                <li key={idx}>{resp}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* JD Score Breakdown (when populated by Scoring Engine) */}
      {scoreReport && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Match Score Breakdown</h2>
            <span className="text-2xl font-extrabold text-brand-400">{scoreReport.overallScore} / 100</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {Object.entries(scoreReport.categories).map(([key, cat]) => (
              <div key={key} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-200">{cat.name}</span>
                  <span className="text-brand-300">{cat.score} / 100</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-brand-500 h-full rounded-full" style={{ width: `${cat.score}%` }} />
                </div>
                <p className="text-[11px] text-slate-400">{cat.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent JD History Tracker */}
      {jobHistory.length > 0 && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>Tracked JD Analyses ({jobHistory.length})</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {jobHistory.slice(0, 6).map((job) => (
              <div
                key={job.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{job.roleTitle}</div>
                  <div className="text-[11px] text-slate-400">{job.companyName}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-500/15 text-brand-300 border border-brand-500/30">
                  {job.matchScore}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
