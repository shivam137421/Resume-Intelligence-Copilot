import React, { useEffect } from 'react';
import {
  Stethoscope,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw,
  Wand2,
  ArrowRight
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import { deduplicateResumeSkills } from '../../utils/defaultResume';

export const HealthCheckView: React.FC = () => {
  const { resume, setResume, healthCheck, runHealthCheck, scoreReport, setActiveTab } = useResume();

  useEffect(() => {
    void runHealthCheck();
  }, [runHealthCheck]);

  const handleDeduplicateSkills = () => {
    const cleaned = deduplicateResumeSkills(resume);
    setResume(cleaned);
  };

  const hasDuplicateIssue = Boolean(
    healthCheck?.issues.some((i) => i.category === 'Duplicate Skills')
  );

  return (
    <div id="health-check-view" className="flex-1 overflow-y-auto space-y-6 text-slate-100 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-4 gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Stethoscope className="w-5 h-5 text-emerald-400" />
            <span>Keyword Gap & Resume Health Diagnostic Scanner</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Detects weak action verbs, duplicate skills, missing dates, link formatting issues, and keyword gaps.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {hasDuplicateIssue && (
            <button
              type="button"
              id="health-dedupe-skills-btn"
              onClick={handleDeduplicateSkills}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold rounded-xl transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Deduplicate Skills</span>
            </button>
          )}
          <button
            type="button"
            id="health-rerun-btn"
            onClick={() => void runHealthCheck()}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Re-Run Diagnostic</span>
          </button>
        </div>
      </div>

      {/* Overall Health Score Card */}
      {healthCheck && (
        <div
          id="health-score-summary-card"
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6"
        >
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Overall Health Score
            </div>
            <div className="text-3xl font-extrabold text-white">
              {healthCheck.overallHealthScore} / 100
            </div>
            <p className="text-xs text-slate-300">
              Found {healthCheck.totalErrors} errors, {healthCheck.totalWarnings} warnings, and{' '}
              {healthCheck.totalInfos} recommendations.
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs font-bold">
            <div className="px-4 py-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 text-center">
              <div>{healthCheck.totalErrors}</div>
              <div className="text-[10px] text-slate-400 font-normal">Errors</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-center">
              <div>{healthCheck.totalWarnings}</div>
              <div className="text-[10px] text-slate-400 font-normal">Warnings</div>
            </div>
            <div className="px-4 py-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 text-center">
              <div>{healthCheck.totalInfos}</div>
              <div className="text-[10px] text-slate-400 font-normal">Infos</div>
            </div>
          </div>
        </div>
      )}

      {/* Matching vs Missing Keyword Chips */}
      {scoreReport && (
        <div
          id="health-keyword-gap-card"
          className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Keyword Coverage Overview</h2>
            <button
              type="button"
              onClick={() => setActiveTab('jd-intelligence')}
              className="text-brand-400 hover:underline flex items-center gap-1 text-[11px]"
            >
              <span>Target JD Matrix</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-emerald-400 font-semibold">
                Matching Terms ({scoreReport.matchingSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {scoreReport.matchingSkills.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25"
                  >
                    ✓ {kw}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-amber-400 font-semibold">
                Missing Terms ({scoreReport.missingSkills.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {scoreReport.missingSkills.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25"
                  >
                    + {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diagnostics List */}
      <div className="space-y-3" id="health-diagnostics-list">
        <h2 className="text-sm font-bold text-white">Diagnostic Issue Checks</h2>

        {healthCheck?.issues.length === 0 ? (
          <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <p className="text-sm font-semibold text-white">Clean Health Audit!</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No weak action verbs, duplicate skills, broken links, or missing dates detected.
            </p>
          </div>
        ) : (
          healthCheck?.issues.map((issue) => (
            <div
              key={issue.id}
              id={`health-issue-${issue.id}`}
              className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-start space-x-3 text-xs"
            >
              {issue.severity === 'error' && (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              {issue.severity === 'warning' && (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              {issue.severity === 'info' && (
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              )}

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">
                    {issue.category} • {issue.section}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                      issue.severity === 'error'
                        ? 'bg-rose-500/20 text-rose-300'
                        : issue.severity === 'warning'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {issue.severity}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{issue.message}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {issue.fixSuggestion && (
                    <p className="text-emerald-400 text-[11px] font-medium">
                      Fix: {issue.fixSuggestion}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      issue.category === 'Duplicate Skills'
                        ? handleDeduplicateSkills()
                        : setActiveTab('editor')
                    }
                    className="text-[11px] text-brand-400 hover:underline font-medium"
                  >
                    {issue.category === 'Duplicate Skills' ? 'Auto-Deduplicate →' : 'Open Editor →'}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
