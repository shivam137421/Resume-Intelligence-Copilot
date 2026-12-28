import React, { useState } from 'react';
import {
  X,
  Globe,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Upload,
  CheckSquare,
  Square,
  Code2,
  FolderGit2
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import { apiClient, ImportedProfilePayload } from '../../services/apiClient';
import { ProjectItem, ResumeData, SocialLink } from '../../types/resume';
import { deepCloneResume, generateUUID } from '../../utils/defaultResume';

const VALID_SOCIAL_PLATFORMS: SocialLink['platform'][] = [
  'github',
  'leetcode',
  'codeforces',
  'codechef',
  'gfg',
  'linkedin',
  'portfolio',
  'other'
];

export const mergeApprovedProfileSelections = (
  currentResume: ResumeData,
  extracted: ImportedProfilePayload,
  approvedSkills: string[],
  approvedProjects: ProjectItem[]
): ResumeData => {
  const updated = deepCloneResume(currentResume);

  // 1. Merge approved unique skills non-destructively
  if (approvedSkills.length > 0) {
    if (updated.skills.length > 0) {
      const existingLower = new Set(
        updated.skills.flatMap((cat) => cat.skills.map((s) => s.toLowerCase().trim()))
      );
      const targetCategory = updated.skills[0];
      approvedSkills.forEach((skill) => {
        if (!existingLower.has(skill.toLowerCase().trim())) {
          targetCategory.skills.push(skill);
          existingLower.add(skill.toLowerCase().trim());
        }
      });
    } else {
      updated.skills.push({
        id: `sk-${generateUUID()}`,
        category: 'Imported Technical Skills',
        skills: [...approvedSkills],
        enabled: true
      });
    }
  }

  // 2. Merge checked repositories / projects with fresh cloned objects
  if (approvedProjects.length > 0) {
    const existingUrls = new Set(
      updated.projects.map((p) => (p.githubUrl || '').toLowerCase().trim()).filter(Boolean)
    );
    const nonDuplicateProjects = approvedProjects.filter(
      (p) => !p.githubUrl || !existingUrls.has(p.githubUrl.toLowerCase().trim())
    );
    updated.projects = [...nonDuplicateProjects, ...updated.projects];
  }

  // 3. Add social link if URL not already in header links
  const cleanRawUrl = (extracted.rawUrl || '').trim();
  if (cleanRawUrl) {
    const existsLink = updated.header.links.some(
      (l) => l.url.toLowerCase().trim() === cleanRawUrl.toLowerCase()
    );
    if (!existsLink) {
      const mappedPlatform: SocialLink['platform'] = VALID_SOCIAL_PLATFORMS.includes(
        extracted.platform as SocialLink['platform']
      )
        ? (extracted.platform as SocialLink['platform'])
        : 'other';

      updated.header.links.push({
        id: `link-${generateUUID()}`,
        platform: mappedPlatform,
        label: extracted.platform.toUpperCase(),
        url: cleanRawUrl,
        enabled: true
      });
    }
  }

  if (!updated.header.location && extracted.location) {
    updated.header.location = extracted.location;
  }
  if (!updated.header.headline && extracted.headline) {
    updated.header.headline = extracted.headline;
  } else if (!updated.header.headline && extracted.bio) {
    updated.header.headline = extracted.bio.slice(0, 80);
  }

  updated.updatedAt = new Date().toISOString();
  return updated;
};

export const ProfileImportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { resume, setResume } = useResume();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<ImportedProfilePayload | null>(null);
  const [selectedProjects, setSelectedProjects] = useState<Record<string, boolean>>({});
  const [selectedSkills, setSelectedSkills] = useState<Record<string, boolean>>({});
  const [includeBioHeadline, setIncludeBioHeadline] = useState(true);
  const [error, setError] = useState('');

  const hydrateReviewState = (profile: ImportedProfilePayload) => {
    setExtracted(profile);
    const initProj: Record<string, boolean> = {};
    profile.projects.forEach((p) => {
      initProj[p.id] = true;
    });
    setSelectedProjects(initProj);

    const initSkills: Record<string, boolean> = {};
    profile.skills.forEach((s) => {
      initSkills[s] = true;
    });
    setSelectedSkills(initSkills);
    setIncludeBioHeadline(true);
  };

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setExtracted(null);

    try {
      const res = await apiClient.importProfile(url.trim());
      if (res.profile) {
        hydrateReviewState(res.profile);
      } else {
        setError('No extractable profile data returned for that URL.');
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to extract profile intelligence. Please verify the URL.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError('');
    setExtracted(null);

    try {
      const res = await apiClient.extractDocument(file);
      const parsed = res.parsedData || {};
      const parsedSkills = (parsed.skills || []).flatMap((cat) => cat.skills || []);
      const synthesized: ImportedProfilePayload = {
        platform: 'portfolio',
        fullName: parsed.header?.fullName || file.name,
        headline: parsed.header?.headline,
        bio: parsed.summary,
        location: parsed.header?.location,
        skills: Array.from(new Set(parsedSkills)),
        projects: parsed.projects || [],
        rawUrl: ''
      };
      hydrateReviewState(synthesized);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Document parsing failed.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const approvedSkillCount = Object.keys(selectedSkills).filter((k) => selectedSkills[k]).length;
  const approvedProjectCount = extracted
    ? extracted.projects.filter((p) => selectedProjects[p.id]).length
    : 0;

  const handleApply = () => {
    if (!extracted) return;

    const approvedSkills = Object.keys(selectedSkills).filter((k) => selectedSkills[k]);
    const approvedProjects = extracted.projects.filter((p) => selectedProjects[p.id]);
    const profileToMerge: ImportedProfilePayload = includeBioHeadline
      ? extracted
      : { ...extracted, bio: undefined, headline: undefined };

    const merged = mergeApprovedProfileSelections(
      resume,
      profileToMerge,
      approvedSkills,
      approvedProjects
    );
    setResume(merged);
    onClose();
  };

  return (
    <div
      id="profile-import-wizard-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 text-slate-100 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Profile Review & Import Approval Wizard</h2>
              <p className="text-[11px] text-slate-400">
                Inspect and approve extracted skills, repositories, or parsed documents before merging.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* URL Fetch Form & Quick File Upload */}
        <form onSubmit={handleFetch} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              id="profile-import-url-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/torvalds, https://leetcode.com/u/handle, or Codeforces URL"
              className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              id="profile-fetch-btn"
              disabled={loading || !url.trim()}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-all flex items-center space-x-1.5"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{loading ? 'Extracting...' : 'Fetch Profile'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
            <div className="flex items-center space-x-2">
              <span>Quick test:</span>
              <button
                type="button"
                onClick={() => setUrl('https://github.com/torvalds')}
                className="hover:text-brand-300 underline"
              >
                GitHub
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => setUrl('https://leetcode.com/u/alexrivera')}
                className="hover:text-brand-300 underline"
              >
                LeetCode
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => setUrl('https://codeforces.com/profile/tourist')}
                className="hover:text-brand-300 underline"
              >
                Codeforces
              </button>
            </div>

            <label className="cursor-pointer inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors">
              <Upload className="w-3 h-3 text-brand-400" />
              <span>Upload Resume / Screenshot</span>
              <input
                type="file"
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.webp"
                onChange={handleDocumentImport}
                className="hidden"
              />
            </label>
          </div>
        </form>

        {error && (
          <div className="p-3 bg-rose-950/40 border border-rose-800/50 rounded-xl text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Approval Review Stage */}
        {extracted && (
          <div className="space-y-4 pt-3 border-t border-slate-800" id="profile-approval-review">
            <div className="p-3 bg-slate-800/60 rounded-xl border border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white capitalize">{extracted.platform} Source</span>
                  {extracted.stats &&
                    Object.entries(extracted.stats).map(([key, val]) => (
                      <span
                        key={key}
                        className="px-1.5 py-0.5 text-[10px] rounded bg-slate-900 border border-slate-700 text-slate-300"
                      >
                        {key}: {String(val)}
                      </span>
                    ))}
                </div>
                <p className="text-slate-400 mt-0.5">
                  {extracted.fullName || extracted.username}{' '}
                  {extracted.location ? `• ${extracted.location}` : ''}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                Ready for Approval
              </span>
            </div>

            {/* Optional Headline/Bio toggle */}
            {(extracted.headline || extracted.bio) && (
              <label className="flex items-center space-x-2 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBioHeadline}
                  onChange={(e) => setIncludeBioHeadline(e.target.checked)}
                  className="rounded text-brand-600"
                />
                <span className="text-slate-300 truncate">
                  Fill empty headline from bio: <strong className="text-white">{extracted.headline || extracted.bio}</strong>
                </span>
              </label>
            )}

            {/* Extracted Skills Selection */}
            {extracted.skills.length > 0 && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-brand-400" />
                    Extracted Skills ({approvedSkillCount}/{extracted.skills.length} selected)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const allSelected = approvedSkillCount === extracted.skills.length;
                      const next: Record<string, boolean> = {};
                      extracted.skills.forEach((s) => {
                        next[s] = !allSelected;
                      });
                      setSelectedSkills(next);
                    }}
                    className="text-[11px] text-brand-400 hover:underline flex items-center gap-1"
                  >
                    {approvedSkillCount === extracted.skills.length ? (
                      <>
                        <Square className="w-3 h-3" />
                        <span>Deselect All</span>
                      </>
                    ) : (
                      <>
                        <CheckSquare className="w-3 h-3" />
                        <span>Select All</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  {extracted.skills.map((skill, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setSelectedSkills((prev) => ({ ...prev, [skill]: !prev[skill] }))
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                        selectedSkills[skill]
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {selectedSkills[skill] ? '✓ ' : '+ '}
                      {skill}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Extracted Projects Selection */}
            {extracted.projects.length > 0 && (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5 text-emerald-400" />
                    Extracted Repositories & Projects ({approvedProjectCount}/{extracted.projects.length} selected)
                  </span>
                  <span className="text-[10px] text-slate-500">Click card to toggle inclusion</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                  {extracted.projects.map((proj) => (
                    <div
                      key={proj.id}
                      id={`import-project-option-${proj.id}`}
                      onClick={() =>
                        setSelectedProjects((prev) => ({ ...prev, [proj.id]: !prev[proj.id] }))
                      }
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedProjects[proj.id]
                          ? 'bg-brand-950/40 border-brand-500/50'
                          : 'bg-slate-800/40 border-slate-700/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{proj.title}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedProjects[proj.id])}
                          onChange={() => {}}
                          className="rounded text-brand-600"
                        />
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">{proj.description}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {proj.technologies.map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-1.5 py-0.2 bg-slate-800 text-[10px] text-slate-400 rounded"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Approve & Merge Action */}
            <button
              type="button"
              id="profile-approve-merge-btn"
              onClick={handleApply}
              className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-brand-600 hover:from-emerald-500 hover:to-brand-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Approve & Merge Selected ({approvedProjectCount} projects, {approvedSkillCount} skills)
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
