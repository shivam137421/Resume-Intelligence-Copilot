import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  ResumeData,
  HeaderData,
  ResumeVersion,
  JobDescription,
  ScoreBreakdown,
  HealthCheckResult,
  AIDiffPatch,
  ContentLibraryItem,
  JobApplicationHistory,
  WorkspaceTab,
  ResumeTemplateId,
  CreateResumeOptions,
  TemplateMetadata,
  ResumeSectionConfig,
  SyncStatus
} from '../types/resume';
import {
  createInitialResume,
  createInitialVersions,
  deepCloneResume,
  deepClone,
  generateLatexFromResume,
  createNewResume as createNewResumeFactory,
  switchResumeTemplate,
  RESUME_TEMPLATES,
  normalizeSectionOrder,
  toggleResumeSection,
  renameResumeSection,
  moveResumeSection,
  addCustomResumeSection,
  removeCustomResumeSection,
  MAX_HISTORY_SIZE,
  HistoryStackState,
  pushHistorySnapshot,
  stepHistoryBack,
  stepHistoryForward,
  applyDiffPatchToResume,
  computeLocalATSScore,
  computeLocalHealthAudit
} from '../utils/defaultResume';
import { apiClient } from '../services/apiClient';
import {
  supabase,
  isSupabaseConfigured,
  upsertResumeToCloud,
  fetchLatestResumeFromCloud,
  upsertVersionToCloud,
  syncContentLibraryItemToCloud
} from '../services/supabaseClient';

export const AUTOSAVE_DEBOUNCE_MS = 400;
export {
  MAX_HISTORY_SIZE,
  pushHistorySnapshot,
  stepHistoryBack,
  stepHistoryForward
};
export type { HistoryStackState };

export interface ResumeContextType {
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  resume: ResumeData;
  setResume: (resume: ResumeData) => void;
  updateResumeField: <K extends keyof ResumeData>(field: K, value: ResumeData[K]) => void;
  updateHeaderField: <K extends keyof HeaderData>(field: K, value: HeaderData[K]) => void;
  versions: ResumeVersion[];
  createVersion: (versionName: string, targetRole?: string, targetCompany?: string) => void;
  restoreVersion: (versionId: string) => void;
  duplicateVersion: (versionId: string) => void;
  deleteVersion: (versionId: string) => void;
  activeJd: JobDescription | null;
  setActiveJd: (jd: JobDescription | null) => void;
  scoreReport: ScoreBreakdown | null;
  setScoreReport: (report: ScoreBreakdown | null) => void;
  recalculateScore: (jdTextOverride?: string) => Promise<void>;
  healthCheck: HealthCheckResult | null;
  setHealthCheck: (health: HealthCheckResult | null) => void;
  runHealthCheck: () => Promise<void>;
  diffPatches: AIDiffPatch[];
  setDiffPatches: React.Dispatch<React.SetStateAction<AIDiffPatch[]>>;
  acceptPatch: (patchId: string) => void;
  rejectPatch: (patchId: string) => void;
  acceptAllPatches: () => void;
  rejectAllPatches: () => void;
  latexCode: string;
  setLatexCode: (code: string) => void;
  syncLatexFromResume: () => Promise<void>;
  isSaving: boolean;
  syncStatus: SyncStatus;
  lastSavedAt: string | null;
  syncError: string | null;
  forceSave: () => Promise<void>;
  pullFromCloud: () => Promise<boolean>;
  contentLibrary: ContentLibraryItem[];
  addToLibrary: (item: Omit<ContentLibraryItem, 'id' | 'userId' | 'createdAt'>) => void;
  removeFromLibrary: (id: string) => void;
  jobHistory: JobApplicationHistory[];
  addJobApplication: (app: Omit<JobApplicationHistory, 'id'>) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyIndex: number;
  historyCount: number;
  maxHistorySize: number;
  resetToDefault: () => void;
  createNewResume: (options?: CreateResumeOptions) => ResumeData;
  initializeFromTemplate: (templateId: ResumeTemplateId, title?: string, useSampleData?: boolean) => ResumeData;
  switchTemplate: (templateId: ResumeTemplateId) => void;
  availableTemplates: TemplateMetadata[];
  activeResumeId: string;
  sectionOrder: ResumeSectionConfig[];
  toggleSection: (sectionId: string) => void;
  renameSection: (sectionId: string, newTitle: string) => void;
  moveSection: (sectionId: string, direction: 'up' | 'down') => void;
  addCustomSection: (title?: string) => void;
  removeCustomSection: (customSectionId: string) => void;
}

export const ResumeContext = createContext<ResumeContextType | undefined>(undefined);

const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // In private browsing or sandboxed iframe
    }
    return null;
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Storage quota or sandboxed
    }
  }
};

export const ResumeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');

  const [resume, setResumeState] = useState<ResumeData>(() => {
    const local = safeLocalStorage.getItem('ai_resume_active');
    if (local) {
      try {
        return JSON.parse(local) as ResumeData;
      } catch {
        // Fallback if corrupted
      }
    }
    return createInitialResume();
  });

  // Undo/Redo stack with deep cloned snapshots (tracks up to 20 granular changes)
  const [historyState, setHistoryState] = useState<HistoryStackState>(() => ({
    snapshots: [deepCloneResume(resume)],
    pointer: 0
  }));
  const historyStateRef = useRef<HistoryStackState>(historyState);

  useEffect(() => {
    historyStateRef.current = historyState;
  }, [historyState]);

  const [versions, setVersions] = useState<ResumeVersion[]>(() => {
    const local = safeLocalStorage.getItem('ai_resume_versions');
    if (local) {
      try {
        return JSON.parse(local) as ResumeVersion[];
      } catch {
        // Fallback
      }
    }
    return createInitialVersions(createInitialResume());
  });

  const [activeJd, setActiveJd] = useState<JobDescription | null>(() => {
    const local = safeLocalStorage.getItem('ai_resume_active_jd');
    if (local) {
      try {
        return JSON.parse(local) as JobDescription;
      } catch {
        // Fallback
      }
    }
    return null;
  });

  const [scoreReport, setScoreReport] = useState<ScoreBreakdown | null>(null);
  const [healthCheck, setHealthCheck] = useState<HealthCheckResult | null>(null);
  const [diffPatches, setDiffPatches] = useState<AIDiffPatch[]>([]);
  const [latexCode, setLatexCode] = useState<string>(() => generateLatexFromResume(resume));
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    safeLocalStorage.getItem('ai_resume_active') ? 'saved' : 'idle'
  );
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() =>
    safeLocalStorage.getItem('ai_resume_last_saved_at')
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const [contentLibrary, setContentLibrary] = useState<ContentLibraryItem[]>(() => {
    const local = safeLocalStorage.getItem('ai_resume_content_library');
    if (local) {
      try {
        return JSON.parse(local) as ContentLibraryItem[];
      } catch {
        // Fallback
      }
    }
    return [];
  });

  const [jobHistory, setJobHistory] = useState<JobApplicationHistory[]>(() => {
    const local = safeLocalStorage.getItem('ai_resume_job_history');
    if (local) {
      try {
        return JSON.parse(local) as JobApplicationHistory[];
      } catch {
        // Fallback
      }
    }
    return [];
  });

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingResumeRef = useRef<ResumeData | null>(null);
  const latestResumeRef = useRef<ResumeData>(resume);

  useEffect(() => {
    latestResumeRef.current = resume;
  }, [resume]);

  // Execute actual persistence write (local cache confirmation + Supabase PostgreSQL upsert)
  const flushPersistence = useCallback(async (targetResume: ResumeData) => {
    const cloned = deepCloneResume(targetResume);
    safeLocalStorage.setItem('ai_resume_active', JSON.stringify(cloned));

    const result = await upsertResumeToCloud(cloned, generateLatexFromResume(cloned));
    const savedTimestamp = result.syncedAt || new Date().toISOString();
    safeLocalStorage.setItem('ai_resume_last_saved_at', savedTimestamp);
    setLastSavedAt(savedTimestamp);

    if (result.success) {
      setSyncError(null);
      setSyncStatus('saved');
    } else {
      setSyncError(result.error || 'Cloud sync failed; saved locally');
      setSyncStatus('error');
    }

    setIsSaving(false);
    pendingResumeRef.current = null;
  }, []);

  // Immediate flush helper for manual trigger or tab close
  const forceSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const target = pendingResumeRef.current || latestResumeRef.current;
    setIsSaving(true);
    setSyncStatus('saving');
    await flushPersistence(target);
  }, [flushPersistence]);

  // Central resume updater: optimistic UI + instant local fallback cache + 400ms debounced cloud sync
  const setResume = useCallback((newResume: ResumeData) => {
    const clonedResume = deepCloneResume(newResume);

    setIsSaving(true);
    setSyncStatus('saving');
    setSyncError(null);

    // Optimistic state + bounded undo/redo history snapshot (up to 20 changes)
    setResumeState(clonedResume);
    latestResumeRef.current = clonedResume;
    pendingResumeRef.current = clonedResume;

    const nextHistory = pushHistorySnapshot(historyStateRef.current, clonedResume, MAX_HISTORY_SIZE);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);

    // Immediate local cache write to guarantee zero data loss on refresh/close
    safeLocalStorage.setItem('ai_resume_active', JSON.stringify(clonedResume));

    // Debounce cloud network write within 400ms
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const toPersist = pendingResumeRef.current || clonedResume;
      void flushPersistence(toPersist);
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [flushPersistence]);

  // Bi-directional cloud pull: hydrates newer cloud resume from Supabase on auth or mount
  const pullFromCloud = useCallback(async (): Promise<boolean> => {
    if (!isSupabaseConfigured || !supabase) {
      return false;
    }
    const cloudResume = await fetchLatestResumeFromCloud();
    if (!cloudResume) {
      return false;
    }

    const cloudUpdated = new Date(cloudResume.updatedAt).getTime();
    const localUpdated = new Date(latestResumeRef.current.updatedAt).getTime();
    const hasLocalCustomizations = Boolean(safeLocalStorage.getItem('ai_resume_active'));

    // Only hydrate automatically if local cache isn't customized or cloud copy is newer
    if (!hasLocalCustomizations || cloudUpdated > localUpdated) {
      const hydrated = deepCloneResume(cloudResume);
      const resetHistory: HistoryStackState = { snapshots: [deepCloneResume(hydrated)], pointer: 0 };
      historyStateRef.current = resetHistory;
      setHistoryState(resetHistory);
      setResumeState(hydrated);
      latestResumeRef.current = hydrated;
      safeLocalStorage.setItem('ai_resume_active', JSON.stringify(hydrated));
      setLastSavedAt(hydrated.updatedAt);
      setSyncStatus('saved');
      return true;
    }
    return false;
  }, []);

  // Guard against browser refresh or tab closing during active debounce window
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const flushSyncLocal = () => {
      const pending = pendingResumeRef.current;
      if (pending) {
        safeLocalStorage.setItem('ai_resume_active', JSON.stringify(pending));
        safeLocalStorage.setItem('ai_resume_last_saved_at', new Date().toISOString());
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && pendingResumeRef.current) {
        void forceSave();
      }
    };

    window.addEventListener('beforeunload', flushSyncLocal);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', flushSyncLocal);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [forceSave]);

  // Hydrate from Supabase when session is established
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;

    void pullFromCloud();

    const {
      data: { subscription }
    } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        void pullFromCloud();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pullFromCloud]);

  // Strictly typed top-level field update
  const updateResumeField = useCallback(<K extends keyof ResumeData>(field: K, value: ResumeData[K]) => {
    const updated: ResumeData = {
      ...deepCloneResume(resume),
      [field]: value,
      updatedAt: new Date().toISOString()
    };
    setResume(updated);
  }, [resume, setResume]);

  // Strictly typed header field update
  const updateHeaderField = useCallback(<K extends keyof HeaderData>(field: K, value: HeaderData[K]) => {
    const updated: ResumeData = {
      ...deepCloneResume(resume),
      header: {
        ...deepClone(resume.header),
        [field]: value
      },
      updatedAt: new Date().toISOString()
    };
    setResume(updated);
  }, [resume, setResume]);

  // Shared helper to commit restored Undo/Redo snapshot and schedule persistence
  const applyHistoryTransition = useCallback((nextHistory: HistoryStackState) => {
    const target = nextHistory.snapshots[nextHistory.pointer];
    if (!target) return;

    const restored = deepCloneResume(target);
    historyStateRef.current = nextHistory;
    setHistoryState(nextHistory);
    setResumeState(restored);
    latestResumeRef.current = restored;
    pendingResumeRef.current = restored;
    safeLocalStorage.setItem('ai_resume_active', JSON.stringify(restored));

    setIsSaving(true);
    setSyncStatus('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      void flushPersistence(pendingResumeRef.current || restored);
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [flushPersistence]);

  // Undo immutable navigation
  const undo = useCallback(() => {
    const current = historyStateRef.current;
    if (current.pointer <= 0) return;
    applyHistoryTransition(stepHistoryBack(current));
  }, [applyHistoryTransition]);

  // Redo immutable navigation
  const redo = useCallback(() => {
    const current = historyStateRef.current;
    if (current.pointer >= current.snapshots.length - 1) return;
    applyHistoryTransition(stepHistoryForward(current));
  }, [applyHistoryTransition]);

  // Recalculate score from active resume (live backend or deterministic offline fallback)
  const recalculateScore = useCallback(async (jdTextOverride?: string) => {
    const text = jdTextOverride ?? activeJd?.rawText ?? '';
    try {
      const score = await apiClient.scoreResume(resume, text);
      setScoreReport(score);
    } catch {
      setScoreReport(computeLocalATSScore(resume, text));
    }
  }, [resume, activeJd]);

  useEffect(() => {
    setScoreReport(computeLocalATSScore(resume, activeJd?.rawText || ''));
  }, [resume, activeJd]);

  // Run health check (live backend or deterministic offline fallback)
  const runHealthCheck = useCallback(async () => {
    try {
      const result = await apiClient.runHealthCheck(resume);
      setHealthCheck(result);
    } catch {
      setHealthCheck(computeLocalHealthAudit(resume));
    }
  }, [resume]);

  useEffect(() => {
    setHealthCheck(computeLocalHealthAudit(resume));
  }, [resume]);

  // Keep LaTeX source synchronized whenever active resume state updates
  useEffect(() => {
    setLatexCode(generateLatexFromResume(resume));
  }, [resume]);

  // LaTeX compiler & source synchronizer
  const syncLatexFromResume = useCallback(async () => {
    try {
      const res = await apiClient.compileLatex(resume);
      if (res.latexSource) {
        setLatexCode(res.latexSource);
        return;
      }
    } catch {
      // Offline fallback: generate locally
    }
    setLatexCode(generateLatexFromResume(resume));
  }, [resume]);

  // Version Control
  const createVersion = useCallback((versionName: string, targetRole?: string, targetCompany?: string) => {
    const cleanName = versionName.trim() || 'Untitled Version';
    const snapshot = deepCloneResume(resume);
    snapshot.title = cleanName;
    const newVer: ResumeVersion = {
      id: `ver-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      resumeId: resume.id,
      versionName: cleanName,
      targetRole: targetRole?.trim() || undefined,
      targetCompany: targetCompany?.trim() || undefined,
      resumeData: snapshot,
      score: scoreReport?.overallScore || 88,
      createdAt: new Date().toISOString()
    };
    const updatedVers = [newVer, ...versions];
    setVersions(updatedVers);
    safeLocalStorage.setItem('ai_resume_versions', JSON.stringify(updatedVers));

    void upsertVersionToCloud(newVer);
  }, [resume, scoreReport, versions]);

  const restoreVersion = useCallback((versionId: string) => {
    const target = versions.find(v => v.id === versionId);
    if (target) {
      setResume(deepCloneResume(target.resumeData));
    }
  }, [versions, setResume]);

  const duplicateVersion = useCallback((versionId: string) => {
    const source = versions.find(v => v.id === versionId);
    if (!source) return;
    const copyName = `${source.versionName} (Copy)`;
    const clonedData = deepCloneResume(source.resumeData);
    clonedData.title = copyName;
    const duplicated: ResumeVersion = {
      ...source,
      id: `ver-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      versionName: copyName,
      resumeData: clonedData,
      createdAt: new Date().toISOString()
    };
    const updated = [duplicated, ...versions];
    setVersions(updated);
    safeLocalStorage.setItem('ai_resume_versions', JSON.stringify(updated));
    void upsertVersionToCloud(duplicated);
  }, [versions]);

  const deleteVersion = useCallback((versionId: string) => {
    const updated = versions.filter(v => v.id !== versionId);
    setVersions(updated);
    safeLocalStorage.setItem('ai_resume_versions', JSON.stringify(updated));
  }, [versions]);

  // AI Diff Patch resolutions
  const acceptPatch = useCallback((patchId: string) => {
    const target = diffPatches.find((p) => p.id === patchId && !p.applied);
    if (target) {
      setResume(applyDiffPatchToResume(resume, target));
    }
    setDiffPatches((prev) => prev.map((p) => (p.id === patchId ? { ...p, applied: true } : p)));
  }, [diffPatches, resume, setResume]);

  const rejectPatch = useCallback((patchId: string) => {
    setDiffPatches((prev) => prev.filter((p) => p.id !== patchId));
  }, []);

  const acceptAllPatches = useCallback(() => {
    let nextResume = deepCloneResume(resume);
    let mutated = false;
    diffPatches.forEach((p) => {
      if (!p.applied) {
        nextResume = applyDiffPatchToResume(nextResume, p);
        mutated = true;
      }
    });
    if (mutated) {
      setResume(nextResume);
    }
    setDiffPatches((prev) => prev.map((p) => ({ ...p, applied: true })));
  }, [diffPatches, resume, setResume]);

  const rejectAllPatches = useCallback(() => {
    setDiffPatches([]);
  }, []);

  // Content Library Management
  const addToLibrary = useCallback((item: Omit<ContentLibraryItem, 'id' | 'userId' | 'createdAt'>) => {
    const newItem: ContentLibraryItem = {
      ...item,
      id: `lib-${Date.now()}`,
      userId: 'user-local',
      createdAt: new Date().toISOString()
    };
    const updated = [newItem, ...contentLibrary];
    setContentLibrary(updated);
    safeLocalStorage.setItem('ai_resume_content_library', JSON.stringify(updated));

    void syncContentLibraryItemToCloud(newItem);
  }, [contentLibrary]);

  const removeFromLibrary = useCallback((id: string) => {
    const updated = contentLibrary.filter(item => item.id !== id);
    setContentLibrary(updated);
    safeLocalStorage.setItem('ai_resume_content_library', JSON.stringify(updated));
  }, [contentLibrary]);

  // Job Application Tracking
  const addJobApplication = useCallback((app: Omit<JobApplicationHistory, 'id'>) => {
    const newApp: JobApplicationHistory = {
      ...app,
      id: `app-${Date.now()}`
    };
    const updated = [newApp, ...jobHistory];
    setJobHistory(updated);
    safeLocalStorage.setItem('ai_resume_job_history', JSON.stringify(updated));
  }, [jobHistory]);

  // Reset to default sample resume
  const resetToDefault = useCallback(() => {
    const initial = createInitialResume();
    setResume(initial);
  }, [setResume]);

  // Create new resume from scratch or professional template
  const createNewResume = useCallback((options?: CreateResumeOptions): ResumeData => {
    const newResume = createNewResumeFactory(options);
    setResume(newResume);
    return newResume;
  }, [setResume]);

  // Convenience helper for initializing from a specific template
  const initializeFromTemplate = useCallback(
    (templateId: ResumeTemplateId, title?: string, useSampleData: boolean = true): ResumeData => {
      return createNewResume({
        templateId,
        title,
        sampleData: useSampleData,
        fromScratch: !useSampleData
      });
    },
    [createNewResume]
  );

  // Switch template layout and styling on existing resume
  const switchTemplate = useCallback(
    (templateId: ResumeTemplateId) => {
      const updated = switchResumeTemplate(resume, templateId);
      setResume(updated);
    },
    [resume, setResume]
  );

  // Dynamic section structure & visibility controls (Checkpoint 14)
  const sectionOrder = normalizeSectionOrder(resume);

  const toggleSection = useCallback(
    (sectionId: string) => {
      setResume(toggleResumeSection(resume, sectionId));
    },
    [resume, setResume]
  );

  const renameSection = useCallback(
    (sectionId: string, newTitle: string) => {
      setResume(renameResumeSection(resume, sectionId, newTitle));
    },
    [resume, setResume]
  );

  const moveSection = useCallback(
    (sectionId: string, direction: 'up' | 'down') => {
      setResume(moveResumeSection(resume, sectionId, direction));
    },
    [resume, setResume]
  );

  const addCustomSection = useCallback(
    (title: string = 'Publications & Awards') => {
      setResume(addCustomResumeSection(resume, title));
    },
    [resume, setResume]
  );

  const removeCustomSection = useCallback(
    (customSectionId: string) => {
      setResume(removeCustomResumeSection(resume, customSectionId));
    },
    [resume, setResume]
  );

  // Sync active JD to safe storage when changed
  useEffect(() => {
    if (activeJd) {
      safeLocalStorage.setItem('ai_resume_active_jd', JSON.stringify(activeJd));
    }
  }, [activeJd]);

  return (
    <ResumeContext.Provider
      value={{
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
        activeJd,
        setActiveJd,
        scoreReport,
        setScoreReport,
        recalculateScore,
        healthCheck,
        setHealthCheck,
        runHealthCheck,
        diffPatches,
        setDiffPatches,
        acceptPatch,
        rejectPatch,
        acceptAllPatches,
        rejectAllPatches,
        latexCode,
        setLatexCode,
        syncLatexFromResume,
        isSaving,
        syncStatus,
        lastSavedAt,
        syncError,
        forceSave,
        pullFromCloud,
        contentLibrary,
        addToLibrary,
        removeFromLibrary,
        jobHistory,
        addJobApplication,
        undo,
        redo,
        canUndo: historyState.pointer > 0,
        canRedo: historyState.pointer < historyState.snapshots.length - 1,
        historyIndex: historyState.pointer,
        historyCount: Math.max(0, historyState.snapshots.length - 1),
        maxHistorySize: MAX_HISTORY_SIZE,
        resetToDefault,
        createNewResume,
        initializeFromTemplate,
        switchTemplate,
        availableTemplates: RESUME_TEMPLATES,
        activeResumeId: resume.id,
        sectionOrder,
        toggleSection,
        renameSection,
        moveSection,
        addCustomSection,
        removeCustomSection
      }}
    >
      {children}
    </ResumeContext.Provider>
  );
};

export const useResume = (): ResumeContextType => {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error('useResume must be used within a ResumeProvider');
  }
  return context;
};
