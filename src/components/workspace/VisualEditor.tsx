import React, { useState, useEffect } from 'react';
import {
  User,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Award,
  Sparkles,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Wand2,
  Globe,
  Bookmark,
  Eye,
  EyeOff,
  Layers,
  AlertCircle,
  GripVertical,
  Undo2,
  Redo2,
  History,
  ChevronsDownUp,
  ChevronsUpDown,
  Linkedin,
  Github,
  Code2,
  Link2,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  ShieldCheck,
  X,
  ArrowUpDown,
  Calendar
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import {
  ExperienceItem,
  ProjectItem,
  EducationItem,
  SkillCategory,
  CertificationItem,
  CustomSection,
  CustomSectionItem,
  HeaderData,
  SocialLink,
  ResumeSectionConfig
} from '../../types/resume';
import {
  generateUUID,
  isSectionEmpty,
  SOCIAL_PLATFORM_PRESETS,
  validateSocialUrl,
  validateContactEmail,
  validatePhoneNumber,
  SKILL_CATEGORY_PRESETS,
  computeSummaryStats,
  tokenizeSkillInput,
  addResumeSkillCategory,
  formatTimelineDate,
  validateDateRange,
  sortChronologicalDesc,
  analyzeBulletQuality,
  addExperienceBullet,
  moveExperienceBullet,
  removeExperienceBullet,
  deepClone
} from '../../utils/defaultResume';

const QUICK_CUSTOM_PRESETS = ['Publications', 'Awards & Honors', 'Open Source', 'Volunteer Experience'];

export const VisualEditor: React.FC = () => {
  const {
    resume,
    setResume,
    sectionOrder,
    toggleSection,
    renameSection,
    moveSection,
    addCustomSection,
    removeCustomSection,
    addToLibrary,
    undo,
    redo,
    canUndo,
    canRedo,
    historyIndex,
    historyCount,
    maxHistorySize
  } = useResume();

  const [newCustomTitle, setNewCustomTitle] = useState('');
  const [newSkillCategoryName, setNewSkillCategoryName] = useState('');
  const [skillDrafts, setSkillDrafts] = useState<Record<string, string>>({});
  const [courseworkDrafts, setCourseworkDrafts] = useState<Record<string, string>>({});
  const [techDrafts, setTechDrafts] = useState<Record<string, string>>({});
  const [librarySavedId, setLibrarySavedId] = useState<string | null>(null);

  // Accordion open/collapsed state across all editor panels
  const [expandedPanels, setExpandedPanels] = useState<Record<string, boolean>>({
    structure: true,
    header: true,
    summary: true,
    skills: true,
    experience: true,
    projects: true,
    education: true,
    certifications: true
  });

  const isAccordionOpen = (panelId: string): boolean => expandedPanels[panelId] !== false;

  const toggleAccordion = (panelId: string) => {
    setExpandedPanels((prev) => ({
      ...prev,
      [panelId]: !(prev[panelId] !== false)
    }));
  };

  const setAllAccordions = (open: boolean) => {
    const nextState: Record<string, boolean> = {
      structure: open,
      header: open
    };
    sectionOrder.forEach((sec) => {
      nextState[sec.id] = open;
    });
    setExpandedPanels(nextState);
  };

  const jumpToPanel = (panelId: string) => {
    setExpandedPanels((prev) => ({ ...prev, [panelId]: true }));
    if (typeof document !== 'undefined') {
      const targetId =
        panelId === 'structure'
          ? 'section-structure-manager'
          : panelId === 'header'
          ? 'editor-section-header'
          : `editor-section-${panelId}`;
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Keyboard shortcuts: Ctrl/Cmd+Z for Undo, Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z for Redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          undo();
        }
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (canRedo) {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, canUndo, canRedo]);

  // Header & Link Helpers
  const handleHeaderChange = <K extends keyof HeaderData>(field: K, value: HeaderData[K]) => {
    setResume({
      ...resume,
      header: { ...resume.header, [field]: value },
      updatedAt: new Date().toISOString()
    });
  };

  const handleLinkChange = <K extends keyof SocialLink>(index: number, field: K, value: SocialLink[K]) => {
    const newLinks = [...resume.header.links];
    newLinks[index] = { ...newLinks[index], [field]: value };
    handleHeaderChange('links', newLinks);
  };

  const addLink = (platform: SocialLink['platform'] = 'other') => {
    const preset = SOCIAL_PLATFORM_PRESETS.find((p) => p.platform === platform) || SOCIAL_PLATFORM_PRESETS[7];
    const newLinks: SocialLink[] = [
      ...resume.header.links,
      {
        id: `lnk-${generateUUID()}`,
        platform: preset.platform,
        label: preset.label,
        url: preset.defaultUrl,
        enabled: true
      }
    ];
    handleHeaderChange('links', newLinks);
  };

  const handleLinkPlatformChange = (index: number, newPlatform: SocialLink['platform']) => {
    const target = resume.header.links[index];
    if (!target) return;
    const preset = SOCIAL_PLATFORM_PRESETS.find((p) => p.platform === newPlatform);
    const oldPreset = SOCIAL_PLATFORM_PRESETS.find((p) => p.platform === target.platform);
    const shouldReplaceLabel = !target.label.trim() || (oldPreset && target.label === oldPreset.label);
    const shouldReplaceUrl = !target.url.trim() || target.url === 'https://' || (oldPreset && target.url === oldPreset.defaultUrl);

    const newLinks = [...resume.header.links];
    newLinks[index] = {
      ...target,
      platform: newPlatform,
      label: shouldReplaceLabel && preset ? preset.label : target.label,
      url: shouldReplaceUrl && preset ? preset.defaultUrl : target.url
    };
    handleHeaderChange('links', newLinks);
  };

  const moveLink = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= resume.header.links.length) return;
    const list = [...resume.header.links];
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    handleHeaderChange('links', list);
  };

  const renderPlatformIcon = (platform: SocialLink['platform']) => {
    switch (platform) {
      case 'linkedin':
        return <Linkedin className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'github':
        return <Github className="w-3.5 h-3.5 text-slate-200 shrink-0" />;
      case 'leetcode':
      case 'codechef':
      case 'gfg':
      case 'codeforces':
        return <Code2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'portfolio':
        return <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      default:
        return <Link2 className="w-3.5 h-3.5 text-brand-400 shrink-0" />;
    }
  };

  // Skill Category Helpers (Customizable Categories + Tokenization + Toggle + Reorder)
  const addSkillCategory = (categoryName?: string, presetSkills: string[] = []) => {
    const nextResume = addResumeSkillCategory(
      resume,
      categoryName || newSkillCategoryName.trim() || 'Tools & Platforms',
      presetSkills
    );
    setResume(nextResume);
    if (!categoryName) {
      setNewSkillCategoryName('');
    }
  };

  const updateSkillCategory = (index: number, partial: Partial<SkillCategory>) => {
    const updated = [...resume.skills];
    updated[index] = { ...updated[index], ...partial };
    setResume({ ...resume, skills: updated, updatedAt: new Date().toISOString() });
  };

  const removeSkillCategory = (index: number) => {
    const targetId = resume.skills[index]?.id;
    const updated = resume.skills.filter((_, i) => i !== index);
    if (targetId) {
      setSkillDrafts((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }
    setResume({ ...resume, skills: updated, updatedAt: new Date().toISOString() });
  };

  const handleSkillTagRemove = (catIdx: number, skillIndex: number) => {
    const targetCat = resume.skills[catIdx];
    if (!targetCat) return;
    const nextSkills = targetCat.skills.filter((_, idx) => idx !== skillIndex);
    updateSkillCategory(catIdx, { skills: nextSkills });
    setSkillDrafts((prev) => ({
      ...prev,
      [targetCat.id]: nextSkills.join(', ')
    }));
  };

  const handleSkillInputChange = (catIdx: number, categoryId: string, rawValue: string) => {
    setSkillDrafts((prev) => ({ ...prev, [categoryId]: rawValue }));
    updateSkillCategory(catIdx, { skills: tokenizeSkillInput(rawValue) });
  };

  const handleSkillInputBlur = (categoryId: string, canonicalSkills: string[]) => {
    setSkillDrafts((prev) => {
      const next = { ...prev };
      delete next[categoryId];
      return next;
    });
    // Ensure input normalizes cleanly on blur
    const targetIdx = resume.skills.findIndex((sk) => sk.id === categoryId);
    if (targetIdx !== -1 && canonicalSkills.length > 0) {
      updateSkillCategory(targetIdx, { skills: canonicalSkills });
    }
  };

  const moveSkillCategory = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= resume.skills.length) return;
    const list = [...resume.skills];
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    setResume({ ...resume, skills: list, updatedAt: new Date().toISOString() });
  };

  // Experience Helpers
  const addExperience = () => {
    const newItem: ExperienceItem = {
      id: `exp-${generateUUID()}`,
      company: 'New Company',
      position: 'Software Engineer',
      location: 'City, State',
      startDate: '2024-01',
      endDate: 'Present',
      current: true,
      bullets: ['Engineered scalable services improving latency by 30%.']
    };
    setResume({ ...resume, experience: [newItem, ...resume.experience], updatedAt: new Date().toISOString() });
  };

  const updateExperience = (index: number, updatedItem: ExperienceItem) => {
    const list = [...resume.experience];
    list[index] = updatedItem;
    setResume({ ...resume, experience: list, updatedAt: new Date().toISOString() });
  };

  const removeExperience = (index: number) => {
    const list = resume.experience.filter((_, i) => i !== index);
    setResume({ ...resume, experience: list, updatedAt: new Date().toISOString() });
  };

  const moveExperience = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= resume.experience.length) return;
    const list = [...resume.experience];
    const [moved] = list.splice(index, 1);
    list.splice(newIdx, 0, moved);
    setResume({ ...resume, experience: list, updatedAt: new Date().toISOString() });
  };

  const sortExperienceChronologically = () => {
    setResume({
      ...resume,
      experience: sortChronologicalDesc(resume.experience),
      updatedAt: new Date().toISOString()
    });
  };

  // Project Helpers
  const addProject = () => {
    const newItem: ProjectItem = {
      id: `proj-${generateUUID()}`,
      title: 'New Project',
      description: 'Full stack application overview.',
      technologies: ['TypeScript', 'React', 'Node.js'],
      bullets: ['Built responsive interface and backend API achieving 99.9% uptime.'],
      githubUrl: 'https://github.com/example/repo'
    };
    setResume({ ...resume, projects: [newItem, ...resume.projects], updatedAt: new Date().toISOString() });
  };

  const updateProject = (index: number, updatedItem: ProjectItem) => {
    const list = [...resume.projects];
    list[index] = updatedItem;
    setResume({ ...resume, projects: list, updatedAt: new Date().toISOString() });
  };

  const removeProject = (index: number) => {
    const targetId = resume.projects[index]?.id;
    const list = resume.projects.filter((_, i) => i !== index);
    if (targetId) {
      setTechDrafts((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }
    setResume({ ...resume, projects: list, updatedAt: new Date().toISOString() });
  };

  const moveProject = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= resume.projects.length) return;
    const list = [...resume.projects];
    const [moved] = list.splice(index, 1);
    list.splice(newIdx, 0, moved);
    setResume({ ...resume, projects: list, updatedAt: new Date().toISOString() });
  };

  // Education Helpers
  const addEducation = () => {
    const newItem: EducationItem = {
      id: `edu-${generateUUID()}`,
      institution: 'University Name',
      degree: 'B.S.',
      fieldOfStudy: 'Computer Science',
      location: 'City, State',
      startDate: '2019-08',
      endDate: '2023-05',
      gpa: '3.8/4.0'
    };
    setResume({ ...resume, education: [...resume.education, newItem], updatedAt: new Date().toISOString() });
  };

  const updateEducation = (index: number, updatedItem: EducationItem) => {
    const list = [...resume.education];
    list[index] = updatedItem;
    setResume({ ...resume, education: list, updatedAt: new Date().toISOString() });
  };

  const removeEducation = (index: number) => {
    const targetId = resume.education[index]?.id;
    const list = resume.education.filter((_, i) => i !== index);
    if (targetId) {
      setCourseworkDrafts((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
    }
    setResume({ ...resume, education: list, updatedAt: new Date().toISOString() });
  };

  const moveEducation = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= resume.education.length) return;
    const list = [...resume.education];
    const [moved] = list.splice(index, 1);
    list.splice(newIdx, 0, moved);
    setResume({ ...resume, education: list, updatedAt: new Date().toISOString() });
  };

  const sortEducationChronologically = () => {
    setResume({
      ...resume,
      education: sortChronologicalDesc(resume.education),
      updatedAt: new Date().toISOString()
    });
  };

  // Certification Helpers
  const addCertification = () => {
    const newItem: CertificationItem = {
      id: `cert-${generateUUID()}`,
      name: 'AWS Certified Solutions Architect',
      issuer: 'Amazon Web Services',
      date: '2024-01'
    };
    setResume({ ...resume, certifications: [...resume.certifications, newItem], updatedAt: new Date().toISOString() });
  };

  const updateCertification = (index: number, updatedItem: CertificationItem) => {
    const list = [...resume.certifications];
    list[index] = updatedItem;
    setResume({ ...resume, certifications: list, updatedAt: new Date().toISOString() });
  };

  const removeCertification = (index: number) => {
    const list = resume.certifications.filter((_, i) => i !== index);
    setResume({ ...resume, certifications: list, updatedAt: new Date().toISOString() });
  };

  // Custom Section Helpers
  const updateCustomSection = (customId: string, updated: CustomSection) => {
    const list = resume.customSections.map((cs) => (cs.id === customId ? updated : cs));
    setResume({ ...resume, customSections: list, updatedAt: new Date().toISOString() });
  };

  const addCustomSectionItem = (customId: string) => {
    const target = resume.customSections.find((cs) => cs.id === customId);
    if (!target) return;
    const newItem: CustomSectionItem = {
      id: `csi-${generateUUID()}`,
      title: 'New Achievement / Entry',
      subtitle: '',
      date: '2025',
      bullets: ['Describe impact or notable recognition.']
    };
    updateCustomSection(customId, { ...target, items: [...target.items, newItem] });
  };

  const handleAddCustomSectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCustomTitle.trim() || 'Awards & Publications';
    addCustomSection(title);
    setNewCustomTitle('');
  };

  const renderSectionIcon = (section: ResumeSectionConfig) => {
    switch (section.key) {
      case 'summary':
        return <Sparkles className="w-4 h-4 text-amber-400" />;
      case 'skills':
        return <Wand2 className="w-4 h-4 text-indigo-400" />;
      case 'experience':
        return <Briefcase className="w-4 h-4 text-emerald-400" />;
      case 'projects':
        return <FolderGit2 className="w-4 h-4 text-purple-400" />;
      case 'education':
        return <GraduationCap className="w-4 h-4 text-cyan-400" />;
      case 'certifications':
        return <Award className="w-4 h-4 text-amber-400" />;
      case 'custom':
        return <Layers className="w-4 h-4 text-brand-400" />;
    }
  };

  const renderSectionBody = (section: ResumeSectionConfig) => {
    switch (section.key) {
      case 'summary': {
        const stats = computeSummaryStats(resume.summary);
        const statusBadge =
          stats.status === 'optimal'
            ? { text: 'Optimal ATS Length', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' }
            : stats.status === 'short'
            ? { text: 'Too Brief — Add Impact Metrics', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/20' }
            : stats.status === 'long'
            ? { text: 'Dense — Trim < 85 Words', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/20' }
            : { text: 'Empty (Omitted)', cls: 'bg-slate-800 text-slate-400 border-slate-700' };

        return (
          <div className="space-y-3" id="editor-summary-panel">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-slate-400">
                Concise 2-4 sentence career summary optimized for ATS & recruiters
              </span>
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold border text-[10px] ${statusBadge.cls}`}
                  id="summary-ats-guidance"
                >
                  {statusBadge.text}
                </span>
                <span className="font-mono text-brand-300" id="summary-word-count">
                  {stats.words} words
                </span>
                <span className="font-mono text-slate-500" id="summary-char-count">
                  ({stats.characters} chars)
                </span>
              </div>
            </div>
            <textarea
              rows={4}
              value={resume.summary}
              onChange={(e) => setResume({ ...resume, summary: e.target.value, updatedAt: new Date().toISOString() })}
              placeholder="Write a concise 2-4 sentence professional summary highlighting years of experience, core stack, and quantified impact..."
              className="w-full p-3 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500 leading-relaxed"
              id="editor-summary-textarea"
            />
            {resume.summary && (
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Estimated recruiter scan time: ~{stats.readingSeconds}s</span>
                <button
                  type="button"
                  onClick={() => setResume({ ...resume, summary: '', updatedAt: new Date().toISOString() })}
                  className="text-slate-400 hover:text-rose-400 transition-colors"
                  id="editor-clear-summary-btn"
                >
                  Clear Summary
                </button>
              </div>
            )}
          </div>
        );
      }

      case 'skills': {
        const totalSkillCount = resume.skills.reduce(
          (acc, cat) => acc + (cat.enabled !== false ? cat.skills.length : 0),
          0
        );

        return (
          <div className="space-y-4" id="editor-skills-panel">
            {/* Skill Category Creator & Presets Toolbar */}
            <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2.5" id="editor-skill-creator-bar">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400">
                  Organize skills into ATS-scannable taxonomy groups with comma-separated tags
                </span>
                <span
                  className="px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-300 border border-brand-500/20 font-mono text-[10px]"
                  id="editor-total-skills-badge"
                >
                  {totalSkillCount} active tags · {resume.skills.length} categories
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newSkillCategoryName}
                  onChange={(e) => setNewSkillCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkillCategory();
                    }
                  }}
                  placeholder="New skill category name (e.g. AI & ML, Languages, Cloud)..."
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  id="new-skill-category-input"
                />
                <button
                  type="button"
                  onClick={() => addSkillCategory()}
                  className="px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-1 shrink-0"
                  id="editor-add-skill-category"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </div>

              {/* Preset Taxonomy Quick Add Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-500 mr-1">Taxonomy Presets:</span>
                {SKILL_CATEGORY_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => addSkillCategory(preset.category, preset.suggestedSkills)}
                    className="px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                    id={`quick-add-skill-${preset.id}`}
                    title={`Add "${preset.category}" with sample tags: ${preset.suggestedSkills.join(', ')}`}
                  >
                    + {preset.category}
                  </button>
                ))}
              </div>
            </div>

            {resume.skills.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No skill categories yet. Empty sections are omitted from preview. Click "+ Add Category" or any preset above.
              </div>
            ) : (
              resume.skills.map((skillCat, catIdx) => {
                const isCatEnabled = skillCat.enabled !== false;
                const inputVal =
                  skillDrafts[skillCat.id] !== undefined
                    ? skillDrafts[skillCat.id]
                    : skillCat.skills.join(', ');

                return (
                  <div
                    key={skillCat.id}
                    className={`p-3.5 rounded-xl border space-y-2.5 text-xs transition-opacity ${
                      isCatEnabled
                        ? 'bg-slate-900/70 border-slate-700/70'
                        : 'bg-slate-900/30 border-slate-800 opacity-60'
                    }`}
                    id={`skill-category-card-${skillCat.id}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={skillCat.category}
                        onChange={(e) => updateSkillCategory(catIdx, { category: e.target.value })}
                        placeholder="Category Name"
                        className="bg-transparent font-semibold text-brand-300 focus:outline-none border-b border-slate-700 focus:border-brand-500 flex-1"
                        id={`skill-category-title-${skillCat.id}`}
                      />
                      <span className="text-[10px] font-mono text-slate-400">
                        {skillCat.skills.length} skills
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={catIdx === 0}
                          onClick={() => moveSkillCategory(catIdx, 'up')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Category Up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={catIdx === resume.skills.length - 1}
                          onClick={() => moveSkillCategory(catIdx, 'down')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Category Down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSkillCategory(catIdx, { enabled: !isCatEnabled })}
                          className={`p-1 rounded transition-colors ${
                            isCatEnabled ? 'text-emerald-400 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                          }`}
                          title={isCatEnabled ? 'Hide category in preview' : 'Show category in preview'}
                        >
                          {isCatEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSkillCategory(catIdx)}
                          className="p-1 text-slate-400 hover:text-rose-400"
                          title="Remove skill category"
                          id={`remove-skill-category-${skillCat.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={inputVal}
                      onChange={(e) => handleSkillInputChange(catIdx, skillCat.id, e.target.value)}
                      onBlur={() => handleSkillInputBlur(skillCat.id, skillCat.skills)}
                      placeholder="Comma separated skills: e.g. PyTorch, TensorFlow, LangChain"
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
                      id={`skill-category-tags-input-${skillCat.id}`}
                    />

                    {/* Tokenized Skill Tag Chips */}
                    {skillCat.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {skillCat.skills.map((tag, sIdx) => (
                          <span
                            key={`${skillCat.id}-tag-${sIdx}`}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 border border-slate-700 text-[11px]"
                            id={`skill-tag-pill-${skillCat.id}-${sIdx}`}
                          >
                            <span>{tag}</span>
                            <button
                              type="button"
                              onClick={() => handleSkillTagRemove(catIdx, sIdx)}
                              className="text-slate-400 hover:text-rose-400 focus:outline-none"
                              aria-label={`Remove ${tag}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        );
      }

      case 'experience':
        return (
          <div className="space-y-3" id="editor-experience-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                {resume.experience.length} position{resume.experience.length === 1 ? '' : 's'}
              </span>
              <div className="flex items-center space-x-2">
                {resume.experience.length > 1 && (
                  <button
                    type="button"
                    onClick={sortExperienceChronologically}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 flex items-center space-x-1"
                    title="Sort reverse-chronologically (most recent / Present first)"
                    id="editor-sort-experience-btn"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-brand-400" />
                    <span>Sort Newest First</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={addExperience}
                  className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
                  id="editor-add-experience-btn"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Position</span>
                </button>
              </div>
            </div>

            {resume.experience.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No work experience entries yet. Empty sections are omitted from preview.
              </div>
            ) : (
              resume.experience.map((exp, idx) => {
                const dateCheck = validateDateRange(exp.startDate, exp.endDate, exp.current);
                return (
                  <div
                    key={exp.id}
                    className="p-4 bg-slate-900/60 border border-slate-700/60 rounded-xl space-y-3 text-xs"
                    id={`experience-card-${exp.id}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-200">
                          Position #{idx + 1}: {exp.position || 'Role'}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono">
                          <Calendar className="w-2.5 h-2.5 text-brand-400" />
                          {formatTimelineDate(exp.startDate) || '?'} –{' '}
                          {exp.current ? 'Present' : formatTimelineDate(exp.endDate) || '?'}
                        </span>
                        {!dateCheck.isValid && (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px]"
                            title={dateCheck.reason}
                          >
                            <AlertCircle className="w-2.5 h-2.5" />
                            {dateCheck.reason}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveExperience(idx, 'up')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Position Up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === resume.experience.length - 1}
                          onClick={() => moveExperience(idx, 'down')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Position Down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Company</label>
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => updateExperience(idx, { ...exp, company: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`exp-company-${exp.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Position / Title</label>
                        <input
                          type="text"
                          value={exp.position}
                          onChange={(e) => updateExperience(idx, { ...exp, position: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`exp-position-${exp.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Location</label>
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => updateExperience(idx, { ...exp, location: e.target.value })}
                          placeholder="e.g. San Francisco, CA or Remote"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`exp-location-${exp.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Start Date (YYYY-MM)</label>
                        <input
                          type="text"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(idx, { ...exp, startDate: e.target.value })}
                          placeholder="2023-01"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`exp-startdate-${exp.id}`}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-slate-400">End Date</label>
                          <label className="inline-flex items-center gap-1 text-[11px] text-emerald-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={exp.current}
                              onChange={(e) =>
                                updateExperience(idx, {
                                  ...exp,
                                  current: e.target.checked,
                                  endDate: e.target.checked ? 'Present' : exp.endDate === 'Present' ? '2025-01' : exp.endDate
                                })
                              }
                              className="rounded border-slate-600 bg-slate-900 text-brand-500"
                              id={`exp-current-${exp.id}`}
                            />
                            <span>Current Role</span>
                          </label>
                        </div>
                        <input
                          type="text"
                          value={exp.current ? 'Present' : exp.endDate}
                          disabled={exp.current}
                          onChange={(e) => updateExperience(idx, { ...exp, endDate: e.target.value })}
                          placeholder="2024-12 or Present"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white disabled:opacity-50"
                          id={`exp-enddate-${exp.id}`}
                        />
                      </div>
                    </div>

                    {/* Dynamic Achievement Bullets with Add, Reorder & Delete */}
                    <div id={`exp-bullets-${exp.id}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-slate-400 font-medium">
                          Achievement Bullets ({exp.bullets.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            addToLibrary({
                              category: 'experience',
                              title: `${exp.position} at ${exp.company}`,
                              data: exp,
                              tags: [exp.company]
                            });
                            setLibrarySavedId(exp.id);
                            setTimeout(() => setLibrarySavedId(null), 2000);
                          }}
                          className="text-[11px] text-amber-400 hover:underline flex items-center space-x-1"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{librarySavedId === exp.id ? 'Saved!' : 'Save to Content Library'}</span>
                        </button>
                      </div>
                      {exp.bullets.map((b, bIdx) => {
                        const quality = analyzeBulletQuality(b);
                        return (
                          <div key={bIdx} className="space-y-1 mb-2.5">
                            <div className="flex items-start space-x-2">
                              <div className="flex flex-col space-y-0.5 pt-1">
                                <button
                                  type="button"
                                  disabled={bIdx === 0}
                                  onClick={() => setResume(moveExperienceBullet(resume, idx, bIdx, 'up'))}
                                  className="p-0.5 text-slate-500 hover:text-white disabled:opacity-25"
                                  title="Move Bullet Up"
                                  id={`move-bullet-up-${exp.id}-${bIdx}`}
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={bIdx === exp.bullets.length - 1}
                                  onClick={() => setResume(moveExperienceBullet(resume, idx, bIdx, 'down'))}
                                  className="p-0.5 text-slate-500 hover:text-white disabled:opacity-25"
                                  title="Move Bullet Down"
                                  id={`move-bullet-down-${exp.id}-${bIdx}`}
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={b}
                                onChange={(e) => {
                                  const newBullets = [...exp.bullets];
                                  newBullets[bIdx] = e.target.value;
                                  updateExperience(idx, { ...exp, bullets: newBullets });
                                }}
                                placeholder="Action verb + system/scope + quantified metric (e.g. Reduced API latency by 45%...)"
                                className="flex-1 p-2 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs leading-relaxed"
                                id={`exp-bullet-input-${exp.id}-${bIdx}`}
                              />
                              <button
                                type="button"
                                onClick={() => setResume(removeExperienceBullet(resume, idx, bIdx))}
                                className="p-1.5 text-slate-400 hover:text-rose-400"
                                title="Delete Bullet"
                                id={`remove-bullet-${exp.id}-${bIdx}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center space-x-2 pl-6 text-[10px]">
                              <span className={quality.hasActionVerb ? 'text-emerald-400' : 'text-slate-500'}>
                                {quality.hasActionVerb ? '✓ Action Verb' : 'Tip: Start with action verb'}
                              </span>
                              <span className="text-slate-700">•</span>
                              <span className={quality.hasMetric ? 'text-emerald-400' : 'text-amber-400/80'}>
                                {quality.hasMetric ? '✓ Quantified Metric' : 'Tip: Add metric (%, $, ms)'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setResume(addExperienceBullet(resume, idx))}
                        className="text-[11px] text-brand-400 font-medium hover:underline"
                        id={`add-bullet-btn-${exp.id}`}
                      >
                        + Add Bullet Point
                      </button>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => removeExperience(idx)}
                        className="text-xs text-rose-400 hover:underline flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Position</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );

      case 'projects':
        return (
          <div className="space-y-3" id="editor-projects-panel">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {resume.projects.length} project{resume.projects.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={addProject}
                className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
                id="editor-add-project-btn"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            </div>

            {resume.projects.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No projects listed yet. Empty sections are omitted from preview.
              </div>
            ) : (
              resume.projects.map((proj, idx) => {
                const techValue =
                  techDrafts[proj.id] !== undefined
                    ? techDrafts[proj.id]
                    : proj.technologies.join(', ');
                const ghCheck = proj.githubUrl?.trim() ? validateSocialUrl(proj.githubUrl) : null;
                const liveCheck = proj.liveUrl?.trim() ? validateSocialUrl(proj.liveUrl) : null;
                const githubInvalid = Boolean(ghCheck && !ghCheck.isValid);
                const liveInvalid = Boolean(liveCheck && !liveCheck.isValid);

                return (
                  <div
                    key={proj.id}
                    id={`project-card-${proj.id}`}
                    className="p-4 bg-slate-900/60 border border-slate-700/60 rounded-xl space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="font-semibold text-slate-300">
                        Project #{idx + 1}: {proj.title || 'Untitled Project'}
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          id={`save-project-library-${proj.id}`}
                          onClick={() => {
                            addToLibrary({
                              category: 'project',
                              title: proj.title.trim() || 'Untitled Project',
                              data: deepClone(proj),
                              tags: proj.technologies
                            });
                            setLibrarySavedId(proj.id);
                            setTimeout(() => setLibrarySavedId(null), 2000);
                          }}
                          className="px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 flex items-center space-x-1 transition-colors"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{librarySavedId === proj.id ? 'Saved to Library!' : 'Save to Content Library'}</span>
                        </button>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveProject(idx, 'up')}
                            className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                            title="Move Project Up"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === resume.projects.length - 1}
                            onClick={() => moveProject(idx, 'down')}
                            className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                            title="Move Project Down"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-slate-400 mb-1">Project Title</label>
                        <input
                          type="text"
                          id={`proj-title-${proj.id}`}
                          value={proj.title}
                          onChange={(e) => updateProject(idx, { ...proj, title: e.target.value })}
                          placeholder="e.g. Distributed Task Queue Engine"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 flex items-center gap-1">
                          <Github className="w-3 h-3 text-slate-400" />
                          <span>GitHub Repo URL</span>
                        </label>
                        <input
                          type="text"
                          id={`proj-github-${proj.id}`}
                          value={proj.githubUrl || ''}
                          onChange={(e) => updateProject(idx, { ...proj, githubUrl: e.target.value })}
                          placeholder="https://github.com/username/repo"
                          className={`w-full px-2.5 py-1.5 bg-slate-950 border rounded-lg text-white ${
                            githubInvalid ? 'border-amber-500/70' : 'border-slate-700'
                          }`}
                        />
                        {githubInvalid && (
                          <p className="text-[10px] text-amber-400 mt-1">
                            {ghCheck?.reason || 'Enter a valid URL starting with https:// or http://'}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-slate-400 mb-1 flex items-center gap-1">
                          <Globe className="w-3 h-3 text-slate-400" />
                          <span>Live Demo URL</span>
                        </label>
                        <input
                          type="text"
                          id={`proj-live-${proj.id}`}
                          value={proj.liveUrl || ''}
                          onChange={(e) => updateProject(idx, { ...proj, liveUrl: e.target.value })}
                          placeholder="https://demo.example.com"
                          className={`w-full px-2.5 py-1.5 bg-slate-950 border rounded-lg text-white ${
                            liveInvalid ? 'border-amber-500/70' : 'border-slate-700'
                          }`}
                        />
                        {liveInvalid && (
                          <p className="text-[10px] text-amber-400 mt-1">
                            {liveCheck?.reason || 'Enter a valid URL starting with https:// or http://'}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">Overview Summary</label>
                      <input
                        type="text"
                        id={`proj-desc-${proj.id}`}
                        value={proj.description}
                        onChange={(e) => updateProject(idx, { ...proj, description: e.target.value })}
                        placeholder="Concise one-line architecture summary"
                        className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">
                        Technologies Used (comma-separated)
                      </label>
                      <input
                        type="text"
                        id={`proj-tech-${proj.id}`}
                        value={techValue}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setTechDrafts((prev) => ({ ...prev, [proj.id]: raw }));
                          updateProject(idx, {
                            ...proj,
                            technologies: tokenizeSkillInput(raw)
                          });
                        }}
                        onBlur={() => {
                          setTechDrafts((prev) => {
                            const next = { ...prev };
                            delete next[proj.id];
                            return next;
                          });
                        }}
                        placeholder="React, TypeScript, PostgreSQL, Docker"
                        className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-brand-300"
                      />
                      {proj.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {proj.technologies.map((tech, tIdx) => (
                            <span
                              key={`${tech}-${tIdx}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-500/10 border border-brand-500/20 text-[11px] text-brand-300"
                            >
                              <span>{tech}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextTechs = proj.technologies.filter((_, i) => i !== tIdx);
                                  setTechDrafts((prev) => ({
                                    ...prev,
                                    [proj.id]: nextTechs.join(', ')
                                  }));
                                  updateProject(idx, { ...proj, technologies: nextTechs });
                                }}
                                className="text-brand-400 hover:text-white"
                                title={`Remove ${tech}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Dynamic Project Bullets */}
                    <div id={`proj-bullets-${proj.id}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-slate-400 font-medium">
                          Implementation & Impact Bullets ({proj.bullets.length})
                        </label>
                      </div>
                      {proj.bullets.map((b, bIdx) => {
                        const quality = analyzeBulletQuality(b);
                        return (
                          <div key={bIdx} className="space-y-1 mb-2">
                            <div className="flex items-start space-x-2">
                              <div className="flex flex-col space-y-0.5 pt-1">
                                <button
                                  type="button"
                                  disabled={bIdx === 0}
                                  onClick={() => {
                                    const nextBullets = [...proj.bullets];
                                    const [moved] = nextBullets.splice(bIdx, 1);
                                    nextBullets.splice(bIdx - 1, 0, moved);
                                    updateProject(idx, { ...proj, bullets: nextBullets });
                                  }}
                                  className="text-slate-500 hover:text-white disabled:opacity-20"
                                  title="Move Bullet Up"
                                >
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={bIdx === proj.bullets.length - 1}
                                  onClick={() => {
                                    const nextBullets = [...proj.bullets];
                                    const [moved] = nextBullets.splice(bIdx, 1);
                                    nextBullets.splice(bIdx + 1, 0, moved);
                                    updateProject(idx, { ...proj, bullets: nextBullets });
                                  }}
                                  className="text-slate-500 hover:text-white disabled:opacity-20"
                                  title="Move Bullet Down"
                                >
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={b}
                                onChange={(e) => {
                                  const nextBullets = [...proj.bullets];
                                  nextBullets[bIdx] = e.target.value;
                                  updateProject(idx, { ...proj, bullets: nextBullets });
                                }}
                                placeholder="Architected low-latency pipeline cutting inference latency by 45%..."
                                className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200 resize-y leading-relaxed"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextBullets = proj.bullets.filter((_, i) => i !== bIdx);
                                  updateProject(idx, { ...proj, bullets: nextBullets });
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-400"
                                title="Delete Bullet"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center space-x-2 pl-6 text-[10px]">
                              <span className={quality.hasActionVerb ? 'text-emerald-400' : 'text-amber-400/80'}>
                                {quality.hasActionVerb ? '✓ Strong Action Verb' : 'Tip: Start with an action verb'}
                              </span>
                              <span className="text-slate-700">•</span>
                              <span className={quality.hasMetric ? 'text-emerald-400' : 'text-amber-400/80'}>
                                {quality.hasMetric ? '✓ Quantified Metric' : 'Tip: Add metric (%, $, ms)'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        id={`add-proj-bullet-btn-${proj.id}`}
                        onClick={() =>
                          updateProject(idx, {
                            ...proj,
                            bullets: [...proj.bullets, 'Built scalable feature with measurable performance improvements.']
                          })
                        }
                        className="text-[11px] text-brand-400 font-medium hover:underline"
                      >
                        + Add Bullet Point
                      </button>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => removeProject(idx)}
                        className="text-xs text-rose-400 hover:underline flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Project</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );

      case 'education':
        return (
          <div className="space-y-3" id="editor-education-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                {resume.education.length} degree{resume.education.length === 1 ? '' : 's'}
              </span>
              <div className="flex items-center space-x-2">
                {resume.education.length > 1 && (
                  <button
                    type="button"
                    onClick={sortEducationChronologically}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 flex items-center space-x-1"
                    id="editor-sort-education-btn"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-brand-400" />
                    <span>Sort Newest First</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={addEducation}
                  className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
                  id="editor-add-education-btn"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Degree</span>
                </button>
              </div>
            </div>

            {resume.education.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No education entries yet. Empty sections are omitted from preview.
              </div>
            ) : (
              resume.education.map((edu, idx) => {
                const dateCheck = validateDateRange(edu.startDate, edu.endDate, false);
                const courseworkVal =
                  courseworkDrafts[edu.id] !== undefined
                    ? courseworkDrafts[edu.id]
                    : (edu.relevantCoursework || []).join(', ');

                return (
                  <div
                    key={edu.id}
                    className="p-4 bg-slate-900/60 border border-slate-700/60 rounded-xl space-y-3 text-xs"
                    id={`education-card-${edu.id}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-slate-200">
                          Degree #{idx + 1}: {edu.institution || 'Institution'}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-mono">
                          <Calendar className="w-2.5 h-2.5 text-cyan-400" />
                          {formatTimelineDate(edu.startDate) || '?'} – {formatTimelineDate(edu.endDate) || '?'}
                        </span>
                        {!dateCheck.isValid && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px]">
                            <AlertCircle className="w-2.5 h-2.5" />
                            {dateCheck.reason}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveEducation(idx, 'up')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === resume.education.length - 1}
                          onClick={() => moveEducation(idx, 'down')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                          title="Move Down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Institution</label>
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) => updateEducation(idx, { ...edu, institution: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-institution-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Degree</label>
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => updateEducation(idx, { ...edu, degree: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-degree-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Field of Study</label>
                        <input
                          type="text"
                          value={edu.fieldOfStudy}
                          onChange={(e) => updateEducation(idx, { ...edu, fieldOfStudy: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-field-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Location</label>
                        <input
                          type="text"
                          value={edu.location}
                          onChange={(e) => updateEducation(idx, { ...edu, location: e.target.value })}
                          placeholder="e.g. Berkeley, CA"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-location-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Start Date (YYYY-MM)</label>
                        <input
                          type="text"
                          value={edu.startDate}
                          onChange={(e) => updateEducation(idx, { ...edu, startDate: e.target.value })}
                          placeholder="2019-08"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-startdate-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Graduation Date</label>
                        <input
                          type="text"
                          value={edu.endDate}
                          onChange={(e) => updateEducation(idx, { ...edu, endDate: e.target.value })}
                          placeholder="2023-05"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-enddate-${edu.id}`}
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">GPA</label>
                        <input
                          type="text"
                          value={edu.gpa || ''}
                          onChange={(e) => updateEducation(idx, { ...edu, gpa: e.target.value })}
                          placeholder="e.g. 3.88/4.0"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-gpa-${edu.id}`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-slate-400 mb-1">
                          Relevant Coursework (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={courseworkVal}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCourseworkDrafts((prev) => ({ ...prev, [edu.id]: raw }));
                            updateEducation(idx, { ...edu, relevantCoursework: tokenizeSkillInput(raw) });
                          }}
                          onBlur={() =>
                            setCourseworkDrafts((prev) => {
                              const next = { ...prev };
                              delete next[edu.id];
                              return next;
                            })
                          }
                          placeholder="Data Structures, Algorithms, Operating Systems, Distributed Systems"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                          id={`edu-coursework-input-${edu.id}`}
                        />
                      </div>
                    </div>

                    {edu.relevantCoursework && edu.relevantCoursework.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {edu.relevantCoursework.map((course, cIdx) => (
                          <span
                            key={`${edu.id}-course-${cIdx}`}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 border border-slate-700 text-[11px]"
                            id={`edu-coursework-pill-${edu.id}-${cIdx}`}
                          >
                            <span>{course}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextCourses = (edu.relevantCoursework || []).filter((_, i) => i !== cIdx);
                                updateEducation(idx, { ...edu, relevantCoursework: nextCourses });
                                setCourseworkDrafts((prev) => ({ ...prev, [edu.id]: nextCourses.join(', ') }));
                              }}
                              className="text-slate-400 hover:text-rose-400"
                              aria-label={`Remove ${course}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeEducation(idx)}
                        className="text-xs text-rose-400 hover:underline flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Education</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );

      case 'certifications':
        return (
          <div className="space-y-3" id="editor-certifications-panel">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {resume.certifications.length} certification{resume.certifications.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={addCertification}
                className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
                id="editor-add-cert-btn"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Certification</span>
              </button>
            </div>

            {resume.certifications.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No certifications added yet. Empty sections are omitted from preview.
              </div>
            ) : (
              resume.certifications.map((cert, idx) => {
                const credUrlCheck = cert.credentialUrl?.trim()
                  ? validateSocialUrl(cert.credentialUrl)
                  : null;
                const credUrlInvalid = Boolean(credUrlCheck && !credUrlCheck.isValid);

                return (
                  <div
                    key={cert.id}
                    id={`cert-card-${cert.id}`}
                    className="p-4 bg-slate-900/60 border border-slate-700/60 rounded-xl space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-brand-400" />
                        <span>
                          Certification #{idx + 1}: {cert.name || 'Untitled Certification'}
                        </span>
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          id={`save-cert-library-${cert.id}`}
                          onClick={() => {
                            addToLibrary({
                              category: 'certification',
                              title: cert.name.trim() || 'Untitled Certification',
                              data: deepClone(cert),
                              tags: [cert.issuer, cert.date].filter(Boolean)
                            });
                            setLibrarySavedId(cert.id);
                            setTimeout(() => setLibrarySavedId(null), 2000);
                          }}
                          className="px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 flex items-center space-x-1 transition-colors"
                        >
                          <Bookmark className="w-3 h-3" />
                          <span>{librarySavedId === cert.id ? 'Saved to Library!' : 'Save to Content Library'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCertification(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-400"
                          title="Delete Certification"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-slate-400 mb-1">Certification Name</label>
                        <input
                          type="text"
                          id={`cert-name-${cert.id}`}
                          value={cert.name}
                          onChange={(e) => updateCertification(idx, { ...cert, name: e.target.value })}
                          placeholder="e.g. AWS Certified Solutions Architect"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1 flex items-center justify-between">
                          <span>Issue Date</span>
                          {cert.date && (
                            <span className="text-[10px] text-slate-500">
                              {formatTimelineDate(cert.date)}
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          id={`cert-date-${cert.id}`}
                          value={cert.date}
                          onChange={(e) => updateCertification(idx, { ...cert, date: e.target.value })}
                          placeholder="YYYY-MM"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-400 mb-1">Issuing Organization</label>
                        <input
                          type="text"
                          id={`cert-issuer-${cert.id}`}
                          value={cert.issuer}
                          onChange={(e) => updateCertification(idx, { ...cert, issuer: e.target.value })}
                          placeholder="e.g. Amazon Web Services"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1">Credential ID (optional)</label>
                        <input
                          type="text"
                          id={`cert-cred-id-${cert.id}`}
                          value={cert.credentialId || ''}
                          onChange={(e) => updateCertification(idx, { ...cert, credentialId: e.target.value })}
                          placeholder="e.g. AWS-SAA-90210"
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1 flex items-center gap-1">
                          <Link2 className="w-3 h-3 text-slate-400" />
                          <span>Verification URL (optional)</span>
                        </label>
                        <input
                          type="text"
                          id={`cert-cred-url-${cert.id}`}
                          value={cert.credentialUrl || ''}
                          onChange={(e) => updateCertification(idx, { ...cert, credentialUrl: e.target.value })}
                          placeholder="https://credly.com/badges/..."
                          className={`w-full px-2.5 py-1.5 bg-slate-950 border rounded-lg text-slate-200 ${
                            credUrlInvalid ? 'border-amber-500/70' : 'border-slate-700'
                          }`}
                        />
                        {credUrlInvalid && (
                          <p className="text-[10px] text-amber-400 mt-1">
                            {credUrlCheck?.reason || 'Enter a valid verification URL'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );

      case 'custom': {
        const customId = section.customSectionId || section.id;
        const customSec = resume.customSections.find((cs) => cs.id === customId);
        if (!customSec) return null;

        return (
          <div className="space-y-3" id={`editor-custom-panel-${customSec.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center space-x-2 flex-1 min-w-[200px]">
                <input
                  type="text"
                  id={`custom-section-title-${customSec.id}`}
                  value={section.title}
                  onChange={(e) => renameSection(section.id, e.target.value)}
                  placeholder="Section Title (e.g. Hackathon Awards)"
                  className="flex-1 px-2.5 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs font-semibold text-white"
                />
                <button
                  type="button"
                  id={`custom-section-toggle-${customSec.id}`}
                  onClick={() => toggleSection(section.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium border flex items-center space-x-1 transition-colors ${
                    section.enabled
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {section.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{section.enabled ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  id={`custom-add-entry-${customSec.id}`}
                  onClick={() => addCustomSectionItem(customSec.id)}
                  className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Entry</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeCustomSection(customSec.id)}
                  className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-semibold rounded-lg flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Section</span>
                </button>
              </div>
            </div>

            {customSec.items.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No entries in "{section.title}". Empty sections are omitted from preview.
              </div>
            ) : (
              customSec.items.map((item, itemIdx) => (
                <div
                  key={item.id}
                  id={`custom-item-card-${item.id}`}
                  className="p-3.5 bg-slate-900/60 border border-slate-700/60 rounded-xl space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center space-x-0.5">
                      <button
                        type="button"
                        disabled={itemIdx === 0}
                        onClick={() => {
                          const updated = [...customSec.items];
                          const [moved] = updated.splice(itemIdx, 1);
                          updated.splice(itemIdx - 1, 0, moved);
                          updateCustomSection(customSec.id, { ...customSec, items: updated });
                        }}
                        className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move Entry Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={itemIdx === customSec.items.length - 1}
                        onClick={() => {
                          const updated = [...customSec.items];
                          const [moved] = updated.splice(itemIdx, 1);
                          updated.splice(itemIdx + 1, 0, moved);
                          updateCustomSection(customSec.id, { ...customSec, items: updated });
                        }}
                        className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move Entry Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      id={`custom-item-title-${item.id}`}
                      value={item.title}
                      onChange={(e) => {
                        const updatedItems = [...customSec.items];
                        updatedItems[itemIdx] = { ...item, title: e.target.value };
                        updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                      }}
                      placeholder="Entry Title (e.g. 1st Place — SF AI Hackathon)"
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-semibold"
                    />
                    <input
                      type="text"
                      id={`custom-item-subtitle-${item.id}`}
                      value={item.subtitle || ''}
                      onChange={(e) => {
                        const updatedItems = [...customSec.items];
                        updatedItems[itemIdx] = { ...item, subtitle: e.target.value };
                        updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                      }}
                      placeholder="Subtitle / Venue (optional)"
                      className="w-44 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-300"
                    />
                    <input
                      type="text"
                      id={`custom-item-date-${item.id}`}
                      value={item.date || ''}
                      onChange={(e) => {
                        const updatedItems = [...customSec.items];
                        updatedItems[itemIdx] = { ...item, date: e.target.value };
                        updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                      }}
                      placeholder="Date"
                      className="w-28 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updatedItems = customSec.items.filter((_, idx) => idx !== itemIdx);
                        updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-400"
                      title="Delete Entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Dynamic Bullet Points per Custom Entry */}
                  <div className="space-y-1.5 pl-1" id={`custom-item-bullets-${item.id}`}>
                    {item.bullets.map((b, bIdx) => (
                      <div key={bIdx} className="flex items-center space-x-2">
                        <span className="text-slate-500">•</span>
                        <input
                          type="text"
                          value={b}
                          onChange={(e) => {
                            const nextBullets = [...item.bullets];
                            nextBullets[bIdx] = e.target.value;
                            const updatedItems = [...customSec.items];
                            updatedItems[itemIdx] = { ...item, bullets: nextBullets };
                            updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                          }}
                          placeholder="Impact detail or supporting metric..."
                          className="flex-1 px-2.5 py-1 bg-slate-950 border border-slate-700 rounded-lg text-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextBullets = item.bullets.filter((_, idx) => idx !== bIdx);
                            const updatedItems = [...customSec.items];
                            updatedItems[itemIdx] = { ...item, bullets: nextBullets };
                            updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                          }}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title="Delete Bullet"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      id={`add-custom-bullet-${item.id}`}
                      onClick={() => {
                        const updatedItems = [...customSec.items];
                        updatedItems[itemIdx] = {
                          ...item,
                          bullets: [...item.bullets, 'Highlight achievement or measurable contribution.']
                        };
                        updateCustomSection(customSec.id, { ...customSec, items: updatedItems });
                      }}
                      className="text-[11px] text-brand-400 font-medium hover:underline"
                    >
                      + Add Bullet Point
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        );
      }
    }
  };

  return (
    <div className="flex-1 overflow-y-auto space-y-6 text-slate-100 max-w-6xl mx-auto w-full pb-10">
      {/* Header Title Bar + Global Undo/Redo Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-4 gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <User className="w-5 h-5 text-brand-400" />
            <span>Dynamic Visual Resume Editor</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Multi-panel structured editor with 20-step undo/redo history, collapsible accordions, and live preview sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Undo / Redo Command Controls */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Undo last change (Ctrl+Z)"
              id="editor-undo-btn"
            >
              <Undo2 className="w-3.5 h-3.5 text-brand-400" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Redo change (Ctrl+Y)"
              id="editor-redo-btn"
            >
              <Redo2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Redo</span>
            </button>
            <span
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 px-2 border-l border-slate-800"
              id="editor-history-indicator"
              title={`Tracking up to ${maxHistorySize} granular edits`}
            >
              <History className="w-3 h-3 text-slate-500" />
              {historyIndex}/{historyCount}
            </span>
          </div>

          <div className="text-xs text-slate-400 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
            Doc: <strong className="text-white">{resume.title}</strong>
          </div>
        </div>
      </div>

      {/* Multi-Panel Structured Grid: Outline Navigator + Accordion Form Panels */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Navigation & History Panel */}
        <aside
          className="w-full lg:w-64 shrink-0 space-y-4 lg:sticky lg:top-4"
          id="editor-outline-panel"
        >
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Section Outline
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => setAllAccordions(true)}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                  title="Expand All Panels"
                  id="editor-expand-all-btn"
                >
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAllAccordions(false)}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                  title="Collapse All Panels"
                  id="editor-collapse-all-btn"
                >
                  <ChevronsDownUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <nav className="space-y-1 text-xs" id="editor-section-outline">
              <button
                type="button"
                onClick={() => jumpToPanel('structure')}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <Layers className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                  <span className="truncate font-medium">Section Manager</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => jumpToPanel('header')}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <User className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                  <span className="truncate font-medium">Header & Contact</span>
                </span>
              </button>

              <div className="pt-1 border-t border-slate-800/80 space-y-1">
                {sectionOrder.map((sec) => {
                  const empty = isSectionEmpty(resume, sec);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToPanel(sec.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                        sec.enabled
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          : 'text-slate-500 hover:bg-slate-800/50'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate min-w-0">
                        {renderSectionIcon(sec)}
                        <span className="truncate">{sec.title}</span>
                      </span>
                      {!sec.enabled ? (
                        <EyeOff className="w-3 h-3 text-slate-500 shrink-0" />
                      ) : empty ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title="Empty" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" title="Active" />
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-brand-400" />
                History Stack
              </span>
              <span className="font-mono text-[11px] text-brand-300" id="editor-history-counter">
                {historyCount} / {maxHistorySize}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Safely tracks up to {maxHistorySize} granular edits with instant <strong className="text-slate-200">Ctrl+Z</strong> / <strong className="text-slate-200">Ctrl+Y</strong> restore.
            </p>
          </div>
        </aside>

        {/* Right Structured Accordion Panels Column */}
        <div className="flex-1 min-w-0 w-full space-y-5" id="editor-panels-container">
      {/* 0. Section Structure, Ordering & Visibility Control Panel */}
      <div
        className="bg-slate-900 border border-brand-500/30 rounded-2xl p-5 space-y-4 shadow-lg"
        id="section-structure-manager"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
          <button
            type="button"
            onClick={() => toggleAccordion('structure')}
            className="flex items-center space-x-2 text-left flex-1 min-w-0 group"
            id="accordion-toggle-structure"
          >
            {isAccordionOpen('structure') ? (
              <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0" />
            )}
            <Layers className="w-4 h-4 text-brand-400 shrink-0" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Section Ordering & Visibility Manager
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Toggle sections on/off, rename headings, reorder hierarchy, or add custom sections.
              </p>
            </div>
          </button>
          <span className="text-[11px] font-mono text-slate-400 shrink-0">
            {sectionOrder.length} sections
          </span>
        </div>

        {isAccordionOpen('structure') && (
        <div className="space-y-4" id="accordion-body-structure">
        {/* Ordered Section Rows */}
        <div className="space-y-2">
          {sectionOrder.map((sec, idx) => {
            const empty = isSectionEmpty(resume, sec);
            return (
              <div
                key={sec.id}
                className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all ${
                  sec.enabled
                    ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-950/30 border-slate-800/50 opacity-60'
                }`}
                id={`section-manager-row-${sec.id}`}
              >
                <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-slate-600 flex-shrink-0" />
                  <span className="text-[11px] font-mono text-slate-500 w-5">#{idx + 1}</span>
                  {renderSectionIcon(sec)}
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => renameSection(sec.id, e.target.value)}
                    aria-label={`Rename ${sec.title}`}
                    className="bg-transparent text-xs font-semibold text-white border-b border-transparent hover:border-slate-700 focus:border-brand-500 focus:outline-none px-1 py-0.5 flex-1 min-w-[120px]"
                    id={`section-rename-input-${sec.id}`}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  {/* Empty / Visibility Badge */}
                  {!sec.enabled ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                      Hidden
                    </span>
                  ) : empty ? (
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 flex items-center gap-1"
                      title="Empty sections are gracefully omitted from rendered preview"
                    >
                      <AlertCircle className="w-3 h-3" />
                      Empty (Omitted)
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      Active
                    </span>
                  )}

                  {/* Reorder Up/Down */}
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(sec.id, 'up')}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-25 rounded hover:bg-slate-800"
                    title="Move Section Up"
                    id={`move-section-up-${sec.id}`}
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sectionOrder.length - 1}
                    onClick={() => moveSection(sec.id, 'down')}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-25 rounded hover:bg-slate-800"
                    title="Move Section Down"
                    id={`move-section-down-${sec.id}`}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {/* Visibility Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className={`p-1.5 rounded-lg border text-xs transition-all ${
                      sec.enabled
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                    title={sec.enabled ? 'Disable section in preview' : 'Enable section in preview'}
                    id={`toggle-section-${sec.id}`}
                  >
                    {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  {/* Delete Custom Section */}
                  {sec.key === 'custom' && (
                    <button
                      type="button"
                      onClick={() => removeCustomSection(sec.customSectionId || sec.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete Custom Section"
                      id={`remove-custom-section-${sec.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Custom Section Bar */}
        <form
          onSubmit={handleAddCustomSectionSubmit}
          className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center"
        >
          <input
            type="text"
            value={newCustomTitle}
            onChange={(e) => setNewCustomTitle(e.target.value)}
            placeholder="Custom section title (e.g. Publications, Honors, Open Source)..."
            className="flex-1 px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
            id="add-custom-section-input"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl flex items-center justify-center space-x-1.5 flex-shrink-0"
            id="add-custom-section-btn"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Section</span>
          </button>
        </form>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-500 mr-1">Quick Add:</span>
          {QUICK_CUSTOM_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => addCustomSection(preset)}
              className="px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            >
              + {preset}
            </button>
          ))}
        </div>
        </div>
        )}
      </div>

      {/* 1. Header & Contact Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4" id="editor-section-header">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => toggleAccordion('header')}
            className="flex items-center space-x-2 text-left flex-1 group"
            id="accordion-toggle-header"
          >
            {isAccordionOpen('header') ? (
              <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-white" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white" />
            )}
            <User className="w-4 h-4 text-brand-400" />
            <h2 className="text-sm font-bold text-white">Header & Contact Information</h2>
          </button>
          <span className="text-[11px] text-slate-400">{resume.header.links.length} links</span>
        </div>

        {isAccordionOpen('header') && (
        <div className="space-y-4" id="accordion-body-header">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-slate-400 font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={resume.header.fullName}
              onChange={(e) => handleHeaderChange('fullName', e.target.value)}
              placeholder="e.g. Alex Vance"
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500 font-medium"
              id="header-fullname-input"
            />
          </div>
          <div>
            <label className="block text-slate-400 font-medium mb-1">Professional Headline</label>
            <input
              type="text"
              value={resume.header.headline || ''}
              onChange={(e) => handleHeaderChange('headline', e.target.value)}
              placeholder="e.g. Senior Full Stack & AI Engineer"
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
              id="header-headline-input"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400 font-medium flex items-center gap-1">
                <Mail className="w-3 h-3 text-brand-400" />
                <span>Email</span>
                {resume.header.email && (
                  validateContactEmail(resume.header.email) ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-label="Valid email" />
                  ) : (
                    <AlertCircle className="w-3 h-3 text-amber-400" aria-label="Check email format" />
                  )
                )}
              </label>
              <button
                type="button"
                onClick={() => handleHeaderChange('showEmail', resume.header.showEmail === false)}
                className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                  resume.header.showEmail !== false
                    ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-slate-400 bg-slate-800 border-slate-700'
                }`}
                title="Toggle public visibility of email in preview"
                id="toggle-contact-email"
              >
                {resume.header.showEmail !== false ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                <span>{resume.header.showEmail !== false ? 'Shown' : 'Private'}</span>
              </button>
            </div>
            <input
              type="email"
              value={resume.header.email}
              onChange={(e) => handleHeaderChange('email', e.target.value)}
              placeholder="alex.vance@example.com"
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
              id="header-email-input"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400 font-medium flex items-center gap-1">
                <Phone className="w-3 h-3 text-brand-400" />
                <span>Phone</span>
                {resume.header.phone && (
                  validatePhoneNumber(resume.header.phone) ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-label="Valid phone" />
                  ) : (
                    <AlertCircle className="w-3 h-3 text-amber-400" aria-label="Check phone digits" />
                  )
                )}
              </label>
              <button
                type="button"
                onClick={() => handleHeaderChange('showPhone', resume.header.showPhone === false)}
                className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                  resume.header.showPhone !== false
                    ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-slate-400 bg-slate-800 border-slate-700'
                }`}
                title="Toggle public visibility of phone number in preview"
                id="toggle-contact-phone"
              >
                {resume.header.showPhone !== false ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                <span>{resume.header.showPhone !== false ? 'Shown' : 'Private'}</span>
              </button>
            </div>
            <input
              type="text"
              value={resume.header.phone}
              onChange={(e) => handleHeaderChange('phone', e.target.value)}
              placeholder="+1 (555) 234-5678"
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
              id="header-phone-input"
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-400 font-medium flex items-center gap-1">
                <MapPin className="w-3 h-3 text-brand-400" />
                <span>Location</span>
              </label>
              <button
                type="button"
                onClick={() => handleHeaderChange('showLocation', resume.header.showLocation === false)}
                className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                  resume.header.showLocation !== false
                    ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-slate-400 bg-slate-800 border-slate-700'
                }`}
                title="Toggle visibility of location in preview"
                id="toggle-contact-location"
              >
                {resume.header.showLocation !== false ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                <span>{resume.header.showLocation !== false ? 'Shown' : 'Private'}</span>
              </button>
            </div>
            <input
              type="text"
              value={resume.header.location}
              onChange={(e) => handleHeaderChange('location', e.target.value)}
              placeholder="San Francisco, CA"
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
              id="header-location-input"
            />
          </div>
        </div>

        {/* Social & Professional Links Manager */}
        <div className="pt-4 border-t border-slate-800 space-y-3" id="professional-links-manager">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
                <span>Professional Links & Profiles</span>
              </span>
              <p className="text-[11px] text-slate-400">
                Add LinkedIn, GitHub, LeetCode, Portfolio, or arbitrary custom links with live URL verification & visibility switches.
              </p>
            </div>
            <button
              type="button"
              onClick={() => addLink('other')}
              className="px-2.5 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 transition-colors"
              id="add-link-btn"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Link</span>
            </button>
          </div>

          {/* Quick Add Platform Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 mr-1">Quick Add Platform:</span>
            {SOCIAL_PLATFORM_PRESETS.slice(0, 7).map((preset) => (
              <button
                key={preset.platform}
                type="button"
                onClick={() => addLink(preset.platform)}
                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                id={`quick-add-link-${preset.platform}`}
              >
                {renderPlatformIcon(preset.platform)}
                <span>+ {preset.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {resume.header.links.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-dashed border-slate-700 text-center text-xs text-slate-400">
                No professional links added yet. Click any platform button above to add one.
              </div>
            ) : (
              resume.header.links.map((link, idx) => {
                const urlCheck = validateSocialUrl(link.url);
                const preset = SOCIAL_PLATFORM_PRESETS.find((p) => p.platform === link.platform);
                return (
                  <div
                    key={link.id}
                    className={`p-2.5 rounded-xl border space-y-2 text-xs transition-opacity ${
                      link.enabled
                        ? 'bg-slate-950/80 border-slate-800'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-65'
                    }`}
                    id={`social-link-row-${link.id}`}
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      {/* Platform Icon & Dropdown */}
                      <div className="flex items-center space-x-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5">
                        {renderPlatformIcon(link.platform)}
                        <select
                          value={link.platform}
                          onChange={(e) => handleLinkPlatformChange(idx, e.target.value as SocialLink['platform'])}
                          className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
                          aria-label="Link platform"
                          id={`link-platform-select-${link.id}`}
                        >
                          {SOCIAL_PLATFORM_PRESETS.map((p) => (
                            <option key={p.platform} value={p.platform} className="bg-slate-900 text-white">
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Custom Link Label */}
                      <input
                        type="text"
                        value={link.label}
                        onChange={(e) => handleLinkChange(idx, 'label', e.target.value)}
                        placeholder="Label"
                        className="w-28 sm:w-32 px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-medium focus:outline-none focus:border-brand-500"
                        id={`link-label-input-${link.id}`}
                      />

                      {/* Link URL */}
                      <input
                        type="url"
                        value={link.url}
                        onChange={(e) => handleLinkChange(idx, 'url', e.target.value)}
                        placeholder={preset?.placeholder || 'https://...'}
                        className={`flex-1 min-w-[180px] px-2.5 py-1.5 bg-slate-900 border rounded-lg text-white focus:outline-none ${
                          urlCheck.isValid
                            ? 'border-slate-700 focus:border-brand-500'
                            : 'border-amber-500/60 focus:border-amber-400'
                        }`}
                        id={`link-url-input-${link.id}`}
                      />

                      {/* Validation Badge */}
                      {urlCheck.isValid ? (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[10px] font-semibold shrink-0"
                          title={`Verified URL: ${urlCheck.normalizedUrl}`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-semibold shrink-0"
                          title={urlCheck.reason}
                        >
                          <AlertCircle className="w-3 h-3" />
                          Check URL
                        </span>
                      )}

                      {/* Reorder & Visibility & Delete Controls */}
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveLink(idx, 'up')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-25"
                          title="Move Link Left/Up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === resume.header.links.length - 1}
                          onClick={() => moveLink(idx, 'down')}
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-25"
                          title="Move Link Right/Down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLinkChange(idx, 'enabled', !link.enabled)}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            link.enabled
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                          title={link.enabled ? 'Visible in live preview' : 'Hidden from preview'}
                          id={`toggle-link-${link.id}`}
                        >
                          {link.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const filtered = resume.header.links.filter((_, i) => i !== idx);
                            handleHeaderChange('links', filtered);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10"
                          title="Delete Link"
                          id={`remove-link-${link.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
        </div>
        )}
      </div>

      {/* 2. Dynamic Ordered Section Editor Panels */}
      {sectionOrder.map((section, idx) => {
        const empty = isSectionEmpty(resume, section);
        const panelOpen = isAccordionOpen(section.id);
        return (
          <div
            key={section.id}
            className={`bg-slate-900 border rounded-2xl p-5 space-y-4 transition-all duration-200 ${
              section.enabled ? 'border-slate-800' : 'border-slate-800/50 opacity-75'
            }`}
            id={`editor-section-${section.id}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleAccordion(section.id)}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                  title={panelOpen ? 'Collapse section' : 'Expand section'}
                  id={`accordion-toggle-${section.id}`}
                >
                  {panelOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
                {renderSectionIcon(section)}
                <input
                  type="text"
                  value={section.title}
                  onChange={(e) => renameSection(section.id, e.target.value)}
                  className="bg-transparent text-sm font-bold text-white focus:outline-none border-b border-transparent focus:border-brand-500"
                />
                {!section.enabled && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                    Disabled in Preview
                  </span>
                )}
                {section.enabled && empty && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    Empty — Omitted in Preview
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSection(section.id, 'up')}
                  className="p-1 text-slate-400 hover:text-white disabled:opacity-25 rounded hover:bg-slate-800"
                  title="Move Up"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sectionOrder.length - 1}
                  onClick={() => moveSection(section.id, 'down')}
                  className="p-1 text-slate-400 hover:text-white disabled:opacity-25 rounded hover:bg-slate-800"
                  title="Move Down"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center space-x-1 border transition-colors ${
                    section.enabled
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {section.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{section.enabled ? 'Visible' : 'Hidden'}</span>
                </button>
              </div>
            </div>

            {panelOpen && (
              <div id={`accordion-body-${section.id}`}>
                {section.enabled ? (
                  renderSectionBody(section)
                ) : (
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                    <span>This section is toggled off and omitted from rendered output without deleting your content.</span>
                    <button
                      type="button"
                      onClick={() => toggleSection(section.id)}
                      className="text-brand-400 hover:underline font-semibold ml-3 flex-shrink-0"
                    >
                      Re-enable
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
        </div>
      </div>
    </div>
  );
};
