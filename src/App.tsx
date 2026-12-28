import React, { useState, Component, ErrorInfo, ReactNode } from 'react';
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
import { ContentLibraryView } from './components/workspace/ContentLibraryView';
import { AICopilotChat } from './components/workspace/AICopilotChat';
import { FloatingAssistant } from './components/workspace/FloatingAssistant';
import { JDIntelligenceView } from './components/workspace/JDIntelligenceView';
import { AIDiffViewer } from './components/workspace/AIDiffViewer';
import { HealthCheckView } from './components/workspace/HealthCheckView';
import { LatexEditor } from './components/workspace/LatexEditor';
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
    duplicateVersion,
    deleteVersion,
    createNewResume,
    diffPatches,
    scoreReport,
    healthCheck,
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
  const handleCreateVersion = (versionName: string, targetRole?: string, targetCompany?: string) => {
    createVersion(versionName, targetRole, targetCompany);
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

  const handleDuplicateVersion = (versionId: string) => {
    duplicateVersion(versionId);
    showToast('Duplicated resume version snapshot');
  };

  const handleDeleteVersion = (versionId: string) => {
    deleteVersion(versionId);
    showToast('Deleted resume version');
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

  const unappliedDiffsCount =
    diffPatches.filter((d) => !d.applied).length || pendingDiffs.filter((d) => !d.applied).length;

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
        onDuplicateVersion={handleDuplicateVersion}
        onDeleteVersion={handleDeleteVersion}
        isSaving={isSaving}
        syncStatus={syncStatus}
        lastSavedAt={lastSavedAt}
        scoreBadge={scoreReport ? `${scoreReport.overallScore}%` : '87%'}
        diffBadge={diffPatches.filter((d) => !d.applied).length || undefined}
        healthBadge={healthCheck ? healthCheck.issues.length : 2}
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
          <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <VisualEditor />
            </div>
            <div className="xl:col-span-4 xl:sticky xl:top-24">
              <AICopilotChat />
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: LATEX CODE VIEW                                    */}
        {/* ========================================================= */}
        {activeTab === 'latex' && (
          <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <LatexEditor />
            </div>
            <div className="xl:col-span-4 xl:sticky xl:top-24">
              <AICopilotChat />
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: LIVE PREVIEW VIEW                                  */}
        {/* ========================================================= */}
        {activeTab === 'preview' && (
          <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <ResumePreview onSwitchToEditor={() => setActiveTab('editor')} />
            </div>
            <div className="xl:col-span-4 no-print xl:sticky xl:top-24">
              <AICopilotChat />
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: JD INTELLIGENCE VIEW                               */}
        {/* ========================================================= */}
        {activeTab === 'jd-intelligence' && (
          <JDIntelligenceView />
        )}

        {/* ========================================================= */}
        {/* TAB 6: AI CHANGES (DIFF) VIEW                             */}
        {/* ========================================================= */}
        {activeTab === 'diff' && (
          <AIDiffViewer />
        )}

        {/* ========================================================= */}
        {/* TAB 7: HEALTH CHECK VIEW                                  */}
        {/* ========================================================= */}
        {activeTab === 'health-check' && (
          <HealthCheckView />
        )}

        {/* ========================================================= */}
        {/* TAB 8: CONTENT LIBRARY VIEW                               */}
        {/* ========================================================= */}
        {activeTab === 'content-library' && (
          <ContentLibraryView />
        )}

      </main>

      {/* Persistent Bottom Status Bar across all 8 Tabs */}
      <footer className="no-print bg-slate-900/90 border-t border-slate-800/80 px-4 sm:px-8 py-2 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 select-none">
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
          <span className="text-[11px] text-emerald-400 font-medium">Protected Session</span>
        </div>
      </footer>

      {/* Floating Career & ATS FAQ Advisor */}
      <FloatingAssistant />
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class WorkspaceErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering issue occurred.'
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('WorkspaceErrorBoundary caught exception:', error, info.componentStack);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          id="workspace-error-fallback"
          className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center space-x-2 text-rose-400">
              <AlertCircle className="w-5 h-5" />
              <h2 className="text-base font-bold text-white">Workspace Recovery Mode</h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your local resume data remains safely preserved. Recover the workspace or reset the current view below.
            </p>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-rose-300 break-words">
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="w-full py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl transition-colors"
            >
              Recover Workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function App() {
  return (
    <WorkspaceErrorBoundary>
      <AuthProvider>
        <ResumeProvider>
          <WorkspaceContent />
        </ResumeProvider>
      </AuthProvider>
    </WorkspaceErrorBoundary>
  );
}

export default App;
