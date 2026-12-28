import {
  ResumeData,
  ProjectItem,
  ScoreBreakdown,
  HealthCheckResult,
  JobDescription,
  AIDiffPatch,
  ChatSuggestedAction
} from '../types/resume';

export interface CopilotChatClientResponse {
  success?: boolean;
  message: string;
  reply?: string;
  updatedResume?: ResumeData;
  diffPatches?: AIDiffPatch[];
  suggestedActions?: ChatSuggestedAction[];
}

export interface AnalyzeJdClientResponse {
  success?: boolean;
  extracted: NonNullable<JobDescription['extractedRequirements']> & { title?: string };
}

export interface LinkValidationReportItem {
  url: string;
  label: string;
  isValid: boolean;
  statusCode?: number;
  message: string;
}

export interface ValidateLinksClientResponse {
  success?: boolean;
  allValid?: boolean;
  valid?: boolean;
  reports?: LinkValidationReportItem[];
}

export interface ImportedProfilePayload {
  platform: string;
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

const API_BASE = '/api';

async function parseJson<T>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

export const apiClient = {
  async getStatus(): Promise<{ status: string; uptime: number; timestamp: string }> {
    const res = await fetch(`${API_BASE}/status`);
    if (!res.ok) throw new Error('Status request failed');
    return parseJson(res);
  },

  async extractDocument(file: File): Promise<{
    success?: boolean;
    extractedText: string;
    parsedData?: Partial<ResumeData>;
    metadata?: Record<string, unknown>;
  }> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_BASE}/extract`, {
      method: 'POST',
      body: formData
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(typeof payload.error === 'string' ? payload.error : 'Extraction failed');
    }
    return parseJson(res);
  },

  async importProfile(url: string): Promise<{ success?: boolean; profile?: ImportedProfilePayload }> {
    const res = await fetch(`${API_BASE}/profile/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(typeof payload.error === 'string' ? payload.error : 'Profile extraction failed');
    }
    return parseJson(res);
  },

  async sendCopilotMessage(
    message: string,
    resumeData: ResumeData,
    targetJd?: string
  ): Promise<CopilotChatClientResponse> {
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, resumeData, targetJd })
    });
    if (!res.ok) throw new Error('Copilot request failed');
    return parseJson(res);
  },

  async askFloatingAssistant(question: string): Promise<{ answer: string }> {
    const res = await fetch(`${API_BASE}/ai/faq`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    if (!res.ok) throw new Error('FAQ request failed');
    return parseJson(res);
  },

  async analyzeJd(jdText: string): Promise<AnalyzeJdClientResponse> {
    const res = await fetch(`${API_BASE}/ai/jd-analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jdText })
    });
    if (!res.ok) throw new Error('JD Analysis failed');
    return parseJson(res);
  },

  async optimizeBullets(
    resumeData: ResumeData,
    targetJd?: string
  ): Promise<{ success?: boolean; patches: AIDiffPatch[] }> {
    const res = await fetch(`${API_BASE}/ai/optimize-bullets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData, targetJd })
    });
    if (!res.ok) throw new Error('Bullet optimization failed');
    return parseJson(res);
  },

  async scoreResume(resumeData: ResumeData, jdText: string = ''): Promise<ScoreBreakdown> {
    const res = await fetch(`${API_BASE}/ai/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData, jdText })
    });
    if (!res.ok) throw new Error('Scoring failed');
    return parseJson(res);
  },

  async runHealthCheck(resumeData: ResumeData): Promise<HealthCheckResult> {
    const res = await fetch(`${API_BASE}/health-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData })
    });
    if (!res.ok) throw new Error('Health check failed');
    return parseJson(res);
  },

  async validateLinks(resumeData: ResumeData): Promise<ValidateLinksClientResponse> {
    const res = await fetch(`${API_BASE}/validate-links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData })
    });
    if (!res.ok) throw new Error('Link validation failed');
    return parseJson(res);
  },

  async compileLatex(resumeData: ResumeData): Promise<{ success: boolean; latexSource?: string; pdfUrl?: string }> {
    const res = await fetch(`${API_BASE}/compile-latex`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeData })
    });
    if (!res.ok) throw new Error('LaTeX compilation failed');
    return parseJson(res);
  }
};
