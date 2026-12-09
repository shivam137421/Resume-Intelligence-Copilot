import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  LayoutDashboard,
  FileText,
  Code2,
  Eye,
  Target,
  GitCompare,
  Stethoscope,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Zap,
  Star,
  Download,
  Search,
  ExternalLink,
  Layers,
  Save,
  Plus,
  Trash2,
  Edit3,
  Sliders,
  Maximize2,
  Minimize2,
  Info
} from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Dashboard } from './components/dashboard/Dashboard';
import { VisualEditor } from './components/workspace/VisualEditor';
import { ResumePreview } from './components/workspace/ResumePreview';
import { CreateResumeOptions, HeaderData } from './types/resume';
import {
  deepCloneResume,
  generateLatexFromResume
} from './utils/defaultResume';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ResumeProvider, useResume } from './context/ResumeContext';

function WorkspaceContent() {
  useAuth();
  const {
    activeTab,
    setActiveTab,
    resume,
    setResume,
    updateResumeField,
    updateHeaderField,
    versions,
    createVersion,
    restoreVersion,
    createNewResume,
    isSaving,
    syncStatus,
    lastSavedAt,
    forceSave
  } = useResume();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedLatex, setCopiedLatex] = useState<boolean>(false);

  // AI Diff state for Checkpoint 05 interaction demonstration
  const [pendingDiffs, setPendingDiffs] = useState([
    {
      id: 'diff-1',
      section: 'Professional Summary',
      type: 'enhancement',
      title: 'Strengthen AI Copilot Impact Metrics',
      original:
        'Driven Full Stack Engineer with 4+ years of experience architecting high-concurrency Node.js and React applications...',
      suggestion:
        'Impact-focused Full Stack & AI Systems Engineer with 4+ years driving 45% latency reductions across cloud-native Node.js, React 19, and Gemini LLM copilot microservices serving 500k+ MAU.',
      applied: false
    },
    {
      id: 'diff-2',
      section: 'Technical Skills',
      type: 'addition',
      title: 'Add High-Demand JD Keywords: Kubernetes & Next.js 15',
      original: 'Databases & Cloud: PostgreSQL, Supabase, MongoDB, Redis, Docker, AWS',
      suggestion:
        'Databases & Cloud: PostgreSQL, Supabase, MongoDB, Redis, Docker, Kubernetes, AWS, Next.js 15',
      applied: false
    },
    {
      id: 'diff-3',
      section: 'Work Experience',
      type: 'metric',
      title: 'Quantify Vanguard Team Leadership',
      original:
        'Led a team of 4 engineers in migrating frontend applications to Next.js and React 19...',
      suggestion:
        'Spearheaded an agile team of 4 engineers in migrating frontend architecture to React 19, elevating Lighthouse core web vitals from 62 to 98 and cutting bundle size by 34%.',
      applied: false
    }
  ]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Helper to trigger autosave feedback
  const triggerAutosaveFeedback = () => {
    setResume({
      ...deepCloneResume(resume),
      updatedAt: new Date().toISOString()
    });
  };

  // Create and snapshot a new resume version
  const handleCreateVersion = (versionName: string) => {
    createVersion(versionName);
    showToast(`Created version: "${versionName}"`);
  };

  // Restore an existing version into the active resume state
  const handleRestoreVersion = (versionId: string) => {
    const target = versions.find((v) => v.id === versionId);
    if (target) {
      restoreVersion(versionId);
      showToast(`Switched active resume to: "${target.versionName}"`);
    }
  };

  // Create new resume from scratch or professional template
  const handleCreateResume = (options: CreateResumeOptions) => {
    const newResume = createNewResume(options);
    setActiveTab('editor');
    showToast(`Created new resume: "${newResume.title}"`);
  };

  // Copy LaTeX source to clipboard
  const handleCopyLatex = () => {
    const latex = generateLatexFromResume(resume);
    navigator.clipboard.writeText(latex);
    setCopiedLatex(true);
    showToast('LaTeX source code copied to clipboard!');
    setTimeout(() => setCopiedLatex(false), 2000);
  };

  // Apply AI diff patch to active resume
  const handleApplyDiff = (diffId: string) => {
    const target = pendingDiffs.find((d) => d.id === diffId);
    if (!target || target.applied) return;

    if (diffId === 'diff-1') {
      updateResumeField('summary', target.suggestion);
    } else if (diffId === 'diff-2') {
      const cloned = deepCloneResume(resume);
      const cloudCat = cloned.skills.find((s) => s.category.includes('Databases'));
      if (cloudCat && !cloudCat.skills.includes('Kubernetes')) {
        cloudCat.skills.push('Kubernetes', 'Next.js 15');
      }
      setResume(cloned);
    } else if (diffId === 'diff-3') {
      const cloned = deepCloneResume(resume);
      if (cloned.experience[0] && cloned.experience[0].bullets[2]) {
        cloned.experience[0].bullets[2] = target.suggestion;
      }
      setResume(cloned);
    }

    setPendingDiffs((prev) =>
      prev.map((d) => (d.id === diffId ? { ...d, applied: true } : d))
    );
    showToast(`Applied improvement: "${target.title}"`);
  };

  const unappliedDiffsCount = pendingDiffs.filter((d) => !d.applied).length;

  return (
    <div className="min-h-screen w-full flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-brand-500/30 selection:text-brand-200">
      
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-12 right-6 z-50 flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white shadow-xl shadow-brand-500/20 border border-brand-400/40 text-xs font-medium animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Persistent Application Header & Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        resume={resume}
        versions={versions}
        onCreateVersion={handleCreateVersion}
        onRestoreVersion={handleRestoreVersion}
        isSaving={isSaving}
        syncStatus={syncStatus}
        lastSavedAt={lastSavedAt}
        scoreBadge="87%"
        diffBadge={unappliedDiffsCount || undefined}
        healthBadge={2}
        onSimulateAutosave={() => {
          void forceSave();
          showToast('Resume saved & synchronized');
        }}
        onUpdateHeader={(fields) => {
          const cloned = deepCloneResume(resume);
          cloned.header = { ...cloned.header, ...fields };
          cloned.updatedAt = new Date().toISOString();
          setResume(cloned);
        }}
      />

      {/* Main Workspace Dynamic View Router (Zero Refresh) */}
      <main className="flex-1 flex flex-col overflow-hidden max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* ========================================================= */}
        {/* TAB 1: DASHBOARD VIEW                                     */}
        {/* ========================================================= */}
        {activeTab === 'dashboard' && (
          <Dashboard
            resume={resume}
            setResume={setResume}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            versions={versions}
            restoreVersion={handleRestoreVersion}
            onCreateVersion={handleCreateVersion}
            onCreateResume={handleCreateResume}
            unappliedDiffsCount={unappliedDiffsCount}
            onUpdateHeaderField={(field, value) => updateHeaderField(field as keyof HeaderData, value)}
            onUpdateResumeField={updateResumeField}
            onSimulateAutosave={triggerAutosaveFeedback}
          />
        )}

        {/* ========================================================= */}
        {/* TAB 2: VISUAL EDITOR VIEW                                 */}
        {/* ========================================================= */}
        {activeTab === 'editor' && (
          <VisualEditor />
        )}

        {/* ========================================================= */}
        {/* TAB 3: LATEX CODE VIEW                                    */}
        {/* ========================================================= */}
        {activeTab === 'latex' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-indigo-400" />
                  LaTeX Code Engine (Synchronized)
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Overleaf-grade LaTeX source dynamically generated from the active resume state.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleCopyLatex}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                >
                  {copiedLatex ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLatex ? 'Copied TeX' : 'Copy LaTeX'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-brand-400" />
                  <span>Preview PDF</span>
                </button>
              </div>
            </div>

            {/* LaTeX Code Box */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl">
              <div className="bg-slate-900/90 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono flex items-center gap-2 text-indigo-300">
                  <Code2 className="w-4 h-4 text-indigo-400" />
                  resume_document.tex (Live compiled from React State)
                </span>
                <span className="text-[11px] font-mono text-slate-500">UTF-8 · LaTeX 2e</span>
              </div>
              <pre className="p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-[600px] leading-relaxed custom-scrollbar selection:bg-indigo-500/30">
                <code>{generateLatexFromResume(resume)}</code>
              </pre>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: LIVE PREVIEW VIEW                                  */}
        {/* ========================================================= */}
        {activeTab === 'preview' && (
          <ResumePreview onSwitchToEditor={() => setActiveTab('editor')} />
        )}

        {/* ========================================================= */}
        {/* TAB 5: JD INTELLIGENCE VIEW                               */}
        {/* ========================================================= */}
        {activeTab === 'jd-intelligence' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-rose-400" />
                  Job Description Intelligence Matrix
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  AI match analysis comparing active resume{' '}
                  <strong className="text-white">"{resume.title}"</strong> with target role.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('diff')}
                className="px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-md transition-all flex items-center gap-1.5"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>View Recommended Diffs</span>
              </button>
            </div>

            {/* Target Job Header Card */}
            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                  Target Role
                </span>
                <h2 className="text-lg font-bold text-white mt-1">
                  Senior Staff AI Systems & Full Stack Engineer
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Company: Google Cloud & Core Systems &bull; Level: L6 / Staff &bull; Match:{' '}
                  <span className="text-emerald-400 font-bold">87% Overall ATS Alignment</span>
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-extrabold text-emerald-400">87%</div>
                <div className="text-[11px] text-slate-400">High Interview Probability</div>
              </div>
            </div>

            {/* Skill Gap Analysis */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Matching Keywords Found in Resume (14)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'TypeScript',
                    'React 19',
                    'Node.js',
                    'Express',
                    'PostgreSQL',
                    'Supabase',
                    'Microservices',
                    'Docker',
                    'Redis',
                    'GraphQL',
                    'Python',
                    'REST APIs',
                    'CI/CD',
                    'Tailwind CSS'
                  ].map((kw, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 text-xs bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-md font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  Missing Recommended Keywords (3)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {['Kubernetes', 'Next.js 15', 'Distributed Caching (Memcached)'].map((kw, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 text-xs bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-md font-medium"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 mt-3">
                  These missing skills can be automatically patched via the{' '}
                  <strong className="text-white cursor-pointer" onClick={() => setActiveTab('diff')}>
                    AI Changes tab
                  </strong>
                  .
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 6: AI CHANGES (DIFF) VIEW                             */}
        {/* ========================================================= */}
        {activeTab === 'diff' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <GitCompare className="w-5 h-5 text-amber-400" />
                  AI Suggested Improvements & Diff Viewer
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Accepting diffs applies optimizations directly to the active resume state.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                {unappliedDiffsCount} Pending Diffs
              </span>
            </div>

            <div className="space-y-4">
              {pendingDiffs.map((diff) => (
                <div
                  key={diff.id}
                  className={`p-4 rounded-xl border transition-all ${
                    diff.applied
                      ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                      : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-brand-400 uppercase tracking-wider">
                        {diff.section}
                      </span>
                      <span className="text-xs text-slate-400">&bull;</span>
                      <span className="text-xs font-semibold text-white">{diff.title}</span>
                    </div>
                    {diff.applied ? (
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Applied
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApplyDiff(diff.id)}
                        className="px-3 py-1 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Apply to Resume
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-xs">
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-200">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-400 mb-1">
                        Current Value:
                      </span>
                      {diff.original}
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                        AI Recommended Value:
                      </span>
                      {diff.suggestion}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 7: HEALTH CHECK VIEW                                  */}
        {/* ========================================================= */}
        {activeTab === 'health-check' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-cyan-400" />
                  Automated Resume Health Diagnostic
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Static analysis checking ATS compliance, grammar, metrics, and bullet strength.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-extrabold text-cyan-400">96 / 100</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  ATS Parser Compatibility
                </h3>
                <div className="text-2xl font-bold text-emerald-400">100%</div>
                <p className="text-xs text-slate-400 mt-1">
                  Clean single-column parsing, zero unreadable text frames or complex SVGs.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Quantified Metrics Density
                </h3>
                <div className="text-2xl font-bold text-emerald-400">92%</div>
                <p className="text-xs text-slate-400 mt-1">
                  7 of 8 experience and project bullets include measurable percentage or latency metrics.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Action Verb Diversity
                </h3>
                <div className="text-2xl font-bold text-cyan-400">95%</div>
                <p className="text-xs text-slate-400 mt-1">
                  Strong verbs used: Architected, Engineered, Spearheaded, Optimized.
                </p>
              </div>
            </div>

            {/* Diagnostic Item List */}
            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-white">Diagnostic Rule Checks</h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between text-emerald-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Contact information contains valid email, phone, and location</span>
                  </div>
                  <span className="font-semibold text-emerald-400">PASS</span>
                </div>
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between text-emerald-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Experience dates are consistently ordered (chronological reverse)</span>
                  </div>
                  <span className="font-semibold text-emerald-400">PASS</span>
                </div>
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center justify-between text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    <span>GitHub profile link recommended for Software Engineering role</span>
                  </div>
                  <span className="font-semibold text-amber-400">INFO</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 8: CONTENT LIBRARY VIEW                               */}
        {/* ========================================================= */}
        {activeTab === 'content-library' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-brand-400" />
                  Personal Content & Achievement Library
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Modular career snippets, bullets, and verified projects for instant insertion.
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast('Library item created')}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save New Snippet</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  category: 'Work Bullet',
                  title: 'Distributed Transaction Processing',
                  content:
                    'Engineered distributed 2-phase commit transaction processing engine in Go, processing $40M+ in daily settlement transactions with zero ledger drift.',
                  tags: ['Go', 'Fintech', 'Concurrency', 'High Volume']
                },
                {
                  category: 'Work Bullet',
                  title: 'PostgreSQL Query Optimization',
                  content:
                    'Refactored unindexed join queries on 100M+ row user table, reducing p99 response time from 1.8s to 42ms and saving $14,000/mo in RDS compute.',
                  tags: ['PostgreSQL', 'Performance', 'Database', 'Indexing']
                },
                {
                  category: 'Project',
                  title: 'RAG Knowledge Agent with Vector Embeddings',
                  content:
                    'Built end-to-end RAG system using LangChain, pgvector, and Gemini LLM to query internal engineering documentation with sub-second accuracy.',
                  tags: ['Python', 'Gemini', 'Vector Search', 'AI']
                },
                {
                  category: 'Achievement',
                  title: 'Hackathon Top Innovator',
                  content:
                    'Won 1st Place overall at SF Bay Tech Hackathon among 120 teams for building an automated accessibility screener.',
                  tags: ['Awards', 'Leadership', 'Hackathon']
                }
              ].map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-brand-400 uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-brand-500/10 border border-brand-500/20">
                      {item.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        updateResumeField('summary', `${resume.summary} ${item.content}`);
                        showToast(`Inserted "${item.title}" into resume summary!`);
                      }}
                      className="text-brand-400 hover:text-brand-300 font-medium text-xs flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Insert into Resume
                    </button>
                  </div>
                  <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.content}</p>
                  <div className="flex flex-wrap gap-1 pt-2">
                    {item.tags.map((t, tIdx) => (
                      <span
                        key={tIdx}
                        className="text-[10px] px-1.5 py-0.2 bg-slate-800 text-slate-400 rounded"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* Persistent Bottom Status Bar across all 8 Tabs */}
      <footer className="bg-slate-900/90 border-t border-slate-800/80 px-4 sm:px-8 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 select-none">
        <div className="flex items-center space-x-3">
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Active Workspace: <strong className="text-white capitalize">{activeTab}</strong>
          </span>
          <span className="text-slate-600 hidden sm:inline">&bull;</span>
          <span className="hidden sm:inline text-slate-400">
            Candidate: <strong className="text-slate-200">{resume.header.fullName}</strong>
          </span>
          <span className="text-slate-600 hidden md:inline">&bull;</span>
          <span className="hidden md:inline text-slate-400">
            Document: <strong className="text-slate-200">{resume.title}</strong>
          </span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-[11px] text-slate-400 font-mono" id="footer-autosave-status">
            {isSaving || syncStatus === 'saving' ? (
              <span className="text-amber-400 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
              </span>
            ) : syncStatus === 'error' ? (
              <span className="text-rose-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Cached Locally (Retry Sync)
              </span>
            ) : (
              <span className="text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Saved
              </span>
            )}
          </span>
          <span className="text-slate-600">&bull;</span>
          <span className="text-[11px] text-brand-400 font-medium">Checkpoint 15 Synced</span>
        </div>
      </footer>

    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <ResumeProvider>
        <WorkspaceContent />
      </ResumeProvider>
    </AuthProvider>
  );
}

export default App;
