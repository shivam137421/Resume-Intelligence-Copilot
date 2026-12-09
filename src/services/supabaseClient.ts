import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  ResumeData,
  ResumeVersion,
  ContentLibraryItem,
  CloudSyncResult,
  HeaderData,
  SkillCategory,
  ExperienceItem,
  EducationItem,
  ProjectItem,
  CertificationItem,
  CustomSection,
  ResumeStyling,
  ResumeTemplateId
} from '../types/resume';

const safeEnv: Record<string, string | undefined> =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {}
    : {};

const supabaseUrl: string = (safeEnv.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey: string = (safeEnv.VITE_SUPABASE_ANON_KEY || '').trim();

/**
 * Validates whether Supabase environment variables are properly configured
 * and not set to placeholder values.
 */
export const isSupabaseConfigured: boolean = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-supabase-project') &&
  !supabaseAnonKey.includes('your_supabase_anon_key_here') &&
  !supabaseAnonKey.includes('your-anon-key')
);

/**
 * Resilient Supabase client instance.
 * Gracefully defaults to null when credentials are missing or invalid,
 * enabling seamless local offline fallback.
 */
let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  } catch (error) {
    console.warn('[SupabaseClient] Initialization failed; engaging offline fallback engine:', error);
    clientInstance = null;
  }
}

export const supabase: SupabaseClient | null = clientInstance;

/**
 * Connectivity probe to detect whether the Supabase BaaS is actively reachable.
 * Returns true if the session check succeeds, false on network or auth error.
 */
export const checkSupabaseConnection = async (): Promise<boolean> => {
  if (!supabase || !isSupabaseConfigured) {
    return false;
  }
  try {
    const { error } = await supabase.auth.getSession();
    return !error;
  } catch (err) {
    console.warn('[SupabaseClient] Connectivity probe failed:', err);
    return false;
  }
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Normalizes application resume IDs (e.g. "res-<uuid>" or "res-default-1")
 * into deterministic valid RFC4122 UUIDs compatible with PostgreSQL UUID columns.
 */
export const toValidDatabaseUUID = (rawId: string): string => {
  const cleaned = (rawId || '').replace(/^res-/, '').trim();
  if (UUID_REGEX.test(cleaned)) {
    return cleaned.toLowerCase();
  }

  // Deterministic hash-to-UUID v4 mapping for legacy/slug IDs (e.g. "res-default-1")
  let h1 = 0xdeadbeef ^ rawId.length;
  let h2 = 0x41c6ce57 ^ rawId.length;
  for (let i = 0; i < rawId.length; i++) {
    const ch = rawId.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part1 = ((h1 >>> 0).toString(16)).padStart(8, '0').slice(0, 8);
  const part2 = ((h2 >>> 0).toString(16)).padStart(4, '0').slice(0, 4);
  const part3 = `4${(((h1 ^ h2) >>> 0).toString(16)).padStart(3, '0').slice(0, 3)}`;
  const part4 = `8${(((h1 + h2) >>> 0).toString(16)).padStart(3, '0').slice(0, 3)}`;
  const part5 = `${((h1 >>> 0).toString(16)).padStart(6, '0')}${((h2 >>> 0).toString(16)).padStart(6, '0')}`.slice(0, 12);

  return `${part1}-${part2}-${part3}-${part4}-${part5}`;
};

interface DatabaseResumeRow {
  id: string;
  user_id: string;
  title: string;
  template_id: string;
  header: HeaderData;
  summary: string;
  skills: SkillCategory[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  custom_sections: CustomSection[];
  styling: ResumeStyling;
  latex_source?: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Upserts a resume snapshot into Supabase `public.resumes` table when authenticated.
 * Falls back cleanly to local mode when offline or guest.
 */
export const upsertResumeToCloud = async (
  resume: ResumeData,
  latexSource?: string
): Promise<CloudSyncResult> => {
  const syncedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      success: true,
      source: 'local',
      syncedAt
    };
  }

  try {
    const {
      data: { session },
      error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError) {
      return {
        success: false,
        source: 'local',
        syncedAt,
        error: sessionError.message
      };
    }

    if (!session?.user) {
      return {
        success: true,
        source: 'local',
        syncedAt
      };
    }

    const dbId = toValidDatabaseUUID(resume.id);

    const { error } = await supabase.from('resumes').upsert(
      {
        id: dbId,
        user_id: session.user.id,
        title: resume.title,
        template_id: resume.templateId,
        header: resume.header,
        summary: resume.summary,
        skills: resume.skills,
        experience: resume.experience,
        education: resume.education,
        projects: resume.projects,
        certifications: resume.certifications,
        custom_sections: resume.customSections,
        styling: resume.styling,
        latex_source: latexSource ?? resume.latexSource ?? null,
        updated_at: resume.updatedAt || syncedAt
      },
      { onConflict: 'id' }
    );

    if (error) {
      return {
        success: false,
        source: 'local',
        syncedAt,
        error: error.message
      };
    }

    return {
      success: true,
      source: 'supabase',
      syncedAt
    };
  } catch (err) {
    return {
      success: false,
      source: 'local',
      syncedAt,
      error: err instanceof Error ? err.message : 'Unknown cloud sync error'
    };
  }
};

/**
 * Fetches the most recently updated resume row for the signed-in user from Supabase `public.resumes`.
 */
export const fetchLatestResumeFromCloud = async (): Promise<ResumeData | null> => {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  try {
    const {
      data: { session }
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return null;
    }

    const { data, error } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', session.user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle<DatabaseResumeRow>();

    if (error || !data) {
      return null;
    }

    const validTemplates: ResumeTemplateId[] = [
      'ats-minimal',
      'modern-engineering',
      'executive',
      'one-page-clean'
    ];
    const templateId: ResumeTemplateId = validTemplates.includes(data.template_id as ResumeTemplateId)
      ? (data.template_id as ResumeTemplateId)
      : 'ats-minimal';

    return {
      id: data.id,
      title: data.title || 'Untitled Resume',
      templateId,
      header: data.header,
      summary: data.summary || '',
      skills: Array.isArray(data.skills) ? data.skills : [],
      experience: Array.isArray(data.experience) ? data.experience : [],
      education: Array.isArray(data.education) ? data.education : [],
      projects: Array.isArray(data.projects) ? data.projects : [],
      certifications: Array.isArray(data.certifications) ? data.certifications : [],
      customSections: Array.isArray(data.custom_sections) ? data.custom_sections : [],
      styling: data.styling,
      latexSource: data.latex_source || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  } catch {
    return null;
  }
};

/**
 * Syncs a resume version snapshot to Supabase `public.resume_versions`.
 */
export const upsertVersionToCloud = async (version: ResumeVersion): Promise<CloudSyncResult> => {
  const syncedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return { success: true, source: 'local', syncedAt };
  }

  try {
    const {
      data: { session }
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return { success: true, source: 'local', syncedAt };
    }

    const { error } = await supabase.from('resume_versions').insert({
      resume_id: toValidDatabaseUUID(version.resumeId),
      user_id: session.user.id,
      version_name: version.versionName,
      target_role: version.targetRole,
      target_company: version.targetCompany,
      score: version.score,
      resume_data: version.resumeData
    });

    if (error) {
      return { success: false, source: 'local', syncedAt, error: error.message };
    }

    return { success: true, source: 'supabase', syncedAt };
  } catch (err) {
    return {
      success: false,
      source: 'local',
      syncedAt,
      error: err instanceof Error ? err.message : 'Unknown version sync error'
    };
  }
};

/**
 * Syncs a saved content library block to Supabase `public.content_library`.
 */
export const syncContentLibraryItemToCloud = async (
  item: ContentLibraryItem
): Promise<CloudSyncResult> => {
  const syncedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return { success: true, source: 'local', syncedAt };
  }

  try {
    const {
      data: { session }
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return { success: true, source: 'local', syncedAt };
    }

    const { error } = await supabase.from('content_library').insert({
      user_id: session.user.id,
      category: item.category,
      title: item.title,
      data: item.data,
      tags: item.tags
    });

    if (error) {
      return { success: false, source: 'local', syncedAt, error: error.message };
    }

    return { success: true, source: 'supabase', syncedAt };
  } catch (err) {
    return {
      success: false,
      source: 'local',
      syncedAt,
      error: err instanceof Error ? err.message : 'Unknown content library sync error'
    };
  }
};
