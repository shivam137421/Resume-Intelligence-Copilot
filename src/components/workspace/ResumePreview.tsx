import React, { useEffect, useRef, useState } from 'react';
import {
  Palette,
  Download,
  ExternalLink,
  Eye,
  Linkedin,
  Github,
  Code2,
  Globe,
  Link2,
  Mail,
  Phone,
  MapPin,
  FileText,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import { ResumeTemplateId, ResumeSectionConfig, SocialLink, ResumeStyling } from '../../types/resume';
import {
  RESUME_TEMPLATES,
  getOrderedRenderableSections,
  getEnabledValidLinks,
  formatTimelineDate,
  validateSocialUrl
} from '../../utils/defaultResume';

export interface TemplateLayoutSpec {
  id: ResumeTemplateId;
  paperGapClass: string;
  headerAlignClass: string;
  headerContainerClass: string;
  contactJustifyClass: string;
  headingClass: string;
  sectionWrapperClass: string;
  showTechPills: boolean;
}

export const TEMPLATE_LAYOUT_SPECS: Record<ResumeTemplateId, TemplateLayoutSpec> = {
  'ats-minimal': {
    id: 'ats-minimal',
    paperGapClass: 'space-y-5',
    headerAlignClass: 'text-center',
    headerContainerClass: 'border-b border-slate-200 pb-5',
    contactJustifyClass: 'justify-center',
    headingClass: 'text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-1',
    sectionWrapperClass: 'space-y-2',
    showTechPills: false
  },
  'modern-engineering': {
    id: 'modern-engineering',
    paperGapClass: 'space-y-4',
    headerAlignClass: 'text-left',
    headerContainerClass: 'border-b border-slate-200 pb-4 border-l-4 pl-4',
    contactJustifyClass: 'justify-start',
    headingClass: 'text-xs font-bold uppercase tracking-wider border-l-2 pl-2 py-0.5 bg-slate-50',
    sectionWrapperClass: 'space-y-2',
    showTechPills: true
  },
  executive: {
    id: 'executive',
    paperGapClass: 'space-y-6',
    headerAlignClass: 'text-center',
    headerContainerClass: 'border-b-2 border-slate-300 pb-5',
    contactJustifyClass: 'justify-center',
    headingClass: 'text-[13px] font-bold uppercase tracking-[0.14em] border-b-2 border-slate-300 pb-1',
    sectionWrapperClass: 'space-y-2.5',
    showTechPills: false
  },
  'one-page-clean': {
    id: 'one-page-clean',
    paperGapClass: 'space-y-3',
    headerAlignClass: 'text-center',
    headerContainerClass: 'border-b border-slate-200 pb-3',
    contactJustifyClass: 'justify-center',
    headingClass: 'text-[11px] font-bold uppercase tracking-wider border-b border-slate-200 pb-0.5',
    sectionWrapperClass: 'space-y-1.5',
    showTechPills: false
  }
};

export type PaperFormat = 'letter' | 'a4';

export const PAPER_DIMENSIONS: Record<PaperFormat, { label: string; widthPx: number; heightPx: number }> = {
  letter: { label: 'US Letter (8.5×11")', widthPx: 816, heightPx: 1056 },
  a4: { label: 'A4 (210×297mm)', widthPx: 794, heightPx: 1123 }
};

export interface ResumePreviewProps {
  onSwitchToEditor?: () => void;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({ onSwitchToEditor }) => {
  const { resume, setResume, switchTemplate } = useResume();
  const [zoom, setZoom] = useState<number>(100);
  const [paperFormat, setPaperFormat] = useState<PaperFormat>('letter');
  const [measuredHeight, setMeasuredHeight] = useState<number>(1056);
  const previewRef = useRef<HTMLDivElement>(null);

  const paperDims = PAPER_DIMENSIONS[paperFormat];

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;

    const updateHeight = () => {
      setMeasuredHeight(el.scrollHeight || paperDims.heightPx);
    };
    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }
    return undefined;
  }, [resume, paperFormat, paperDims.heightPx]);

  const estimatedPages = Math.max(1, Math.ceil(measuredHeight / paperDims.heightPx));
  const hasPageOverflow = estimatedPages > 1;

  const paperPaddingClass =
    resume.styling?.margins === 'compact'
      ? 'p-6 md:p-8'
      : resume.styling?.margins === 'spacious'
      ? 'p-10 md:p-14'
      : 'p-8 md:p-12';

  const templates = RESUME_TEMPLATES;
  const layoutSpec = TEMPLATE_LAYOUT_SPECS[resume.templateId] || TEMPLATE_LAYOUT_SPECS['ats-minimal'];
  const activeTemplateMeta =
    templates.find((t) => t.id === resume.templateId) || templates[0];

  const updateStyling = (patch: Partial<ResumeStyling>) => {
    setResume({
      ...resume,
      styling: { ...resume.styling, ...patch },
      updatedAt: new Date().toISOString()
    });
  };

  const handleColorChange = (color: string) => {
    updateStyling({ primaryColor: color });
  };

  const fontSizePx =
    resume.styling?.fontSize === 'sm' ? '11px' : resume.styling?.fontSize === 'lg' ? '13.5px' : '12px';

  // Dynamically compute ordered & non-empty enabled sections
  const renderableSections = getOrderedRenderableSections(resume);
  const validLinks = getEnabledValidLinks(resume.header);

  const renderPreviewLinkIcon = (platform: SocialLink['platform']) => {
    if (resume.styling?.showIcons === false) return null;
    switch (platform) {
      case 'linkedin':
        return <Linkedin className="w-3 h-3" />;
      case 'github':
        return <Github className="w-3 h-3" />;
      case 'leetcode':
      case 'codechef':
      case 'gfg':
      case 'codeforces':
        return <Code2 className="w-3 h-3" />;
      case 'portfolio':
        return <Globe className="w-3 h-3" />;
      default:
        return <Link2 className="w-3 h-3" />;
    }
  };

  const renderSectionContent = (section: ResumeSectionConfig) => {
    const primaryColor = resume.styling?.primaryColor || '#0c8ee9';
    const headingInlineStyle: React.CSSProperties =
      resume.templateId === 'modern-engineering'
        ? { color: primaryColor, borderLeftColor: primaryColor }
        : { color: primaryColor };

    switch (section.key) {
      case 'summary':
        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            <p className="text-xs leading-relaxed text-slate-800 pt-1">{resume.summary}</p>
          </div>
        );

      case 'skills': {
        const activeCategories = resume.skills.filter(
          (sk) => sk.enabled !== false && sk.skills.length > 0
        );
        if (activeCategories.length === 0) return null;

        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            <div className="space-y-1 text-xs pt-0.5">
              {activeCategories.map((sk) => (
                <div key={sk.id} className="flex flex-wrap items-baseline gap-1">
                  <span className="font-semibold text-slate-900 w-44 shrink-0">{sk.category}:</span>
                  {layoutSpec.showTechPills ? (
                    <div className="flex flex-wrap gap-1 flex-1">
                      {sk.skills.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 border border-slate-200 text-slate-800 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-800 flex-1">{sk.skills.join(', ')}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'experience':
        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            {resume.experience.map((exp) => (
              <div key={exp.id} className="space-y-1 text-xs">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 text-sm">{exp.position}</span>
                  <span className="text-slate-600 text-[11px] font-medium">
                    {formatTimelineDate(exp.startDate)} – {exp.current ? 'Present' : formatTimelineDate(exp.endDate)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline italic text-slate-700">
                  <span>{exp.company}</span>
                  <span>{exp.location}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="list-disc list-outside ml-4 space-y-1 text-slate-800 pt-1">
                    {exp.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="leading-relaxed">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        );

      case 'projects':
        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            {resume.projects.map((proj) => {
              const ghCheck = proj.githubUrl ? validateSocialUrl(proj.githubUrl) : null;
              const liveCheck = proj.liveUrl ? validateSocialUrl(proj.liveUrl) : null;
              return (
                <div key={proj.id} className="text-xs space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 font-bold text-slate-900">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span>{proj.title}</span>
                      {proj.technologies.length > 0 &&
                        (layoutSpec.showTechPills ? (
                          <span className="inline-flex flex-wrap gap-1 font-normal">
                            {proj.technologies.map((tech, tIdx) => (
                              <span
                                key={tIdx}
                                className="px-1.5 py-0.2 text-[10px] rounded bg-slate-100 border border-slate-200 text-slate-700"
                              >
                                {tech}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span className="font-normal text-slate-600 text-[11px]">
                            | {proj.technologies.join(', ')}
                          </span>
                        ))}
                    </span>
                    <div className="flex items-center space-x-2 text-[11px] font-normal">
                      {ghCheck?.isValid && (
                        <a
                          href={ghCheck.normalizedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline inline-flex items-center space-x-0.5"
                          style={{ color: primaryColor }}
                        >
                          <span>[GitHub]</span>
                        </a>
                      )}
                      {liveCheck?.isValid && (
                        <a
                          href={liveCheck.normalizedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline inline-flex items-center space-x-0.5"
                          style={{ color: primaryColor }}
                        >
                          <span>[Live Demo]</span>
                        </a>
                      )}
                    </div>
                  </div>
                  {proj.description && <p className="text-slate-700 italic">{proj.description}</p>}
                  {proj.bullets.length > 0 && (
                    <ul className="list-disc list-outside ml-4 space-y-0.5 text-slate-800">
                      {proj.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'education':
        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            {resume.education.map((edu) => (
              <div key={edu.id} className="text-xs space-y-0.5">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{edu.institution}</span>
                  <span className="text-slate-600 text-[11px] font-normal">
                    {formatTimelineDate(edu.startDate)} – {formatTimelineDate(edu.endDate)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700 italic">
                  <span>
                    {edu.degree}
                    {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}
                    {edu.gpa ? ` • GPA: ${edu.gpa}` : ''}
                  </span>
                  {edu.location && <span className="font-normal">{edu.location}</span>}
                </div>
                {edu.relevantCoursework && edu.relevantCoursework.length > 0 && (
                  <p className="text-[11px] text-slate-600 pt-0.5">
                    <span className="font-semibold text-slate-800">Relevant Coursework:</span>{' '}
                    {edu.relevantCoursework.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        );

      case 'certifications':
        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            <div className="space-y-1 text-xs">
              {resume.certifications.map((c) => {
                const urlCheck = c.credentialUrl ? validateSocialUrl(c.credentialUrl) : null;
                return (
                  <div key={c.id} className="flex flex-wrap justify-between items-baseline gap-2">
                    <span className="font-semibold text-slate-900">
                      {c.name} — <span className="font-normal text-slate-700">{c.issuer}</span>
                      {c.credentialId && (
                        <span className="text-[11px] font-normal text-slate-500 ml-1.5">
                          (ID: {c.credentialId})
                        </span>
                      )}
                      {urlCheck?.isValid && (
                        <a
                          href={urlCheck.normalizedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-1.5 text-[11px] font-normal hover:underline"
                          style={{ color: primaryColor }}
                        >
                          [Verify]
                        </a>
                      )}
                    </span>
                    <span className="text-slate-600">{formatTimelineDate(c.date)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );

      case 'custom': {
        const targetId = section.customSectionId || section.id;
        const cs = resume.customSections.find((item) => item.id === targetId);
        if (!cs || !cs.enabled || cs.items.length === 0) return null;

        return (
          <div key={section.id} className={layoutSpec.sectionWrapperClass} id={`preview-section-${section.id}`}>
            <h2 className={layoutSpec.headingClass} style={headingInlineStyle}>
              {section.title}
            </h2>
            <div className="space-y-1.5 text-xs">
              {cs.items.map((item) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.title}
                      {item.subtitle && (
                        <span className="font-normal italic text-slate-700 ml-1.5">— {item.subtitle}</span>
                      )}
                    </span>
                    {item.date && <span className="text-[11px] text-slate-600">{item.date}</span>}
                  </div>
                  {item.bullets.length > 0 && (
                    <ul className="list-disc list-outside ml-4 space-y-0.5 text-slate-800">
                      {item.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 animate-in fade-in duration-150">
      {/* Toolbar Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Eye className="w-5 h-5 text-emerald-400" />
              Live Document Paper Preview
            </h1>
            <span
              id="preview-page-status-badge"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                hasPageOverflow
                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {hasPageOverflow ? (
                <AlertTriangle className="w-3 h-3 text-amber-400" />
              ) : (
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              )}
              <span>
                {estimatedPages} {estimatedPages === 1 ? 'Page • 1-Page Fit' : 'Pages • Overflow Guide Active'}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Active template: <span className="text-slate-200 font-medium">{activeTemplateMeta.name}</span> —{' '}
            {activeTemplateMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Paper Format Switcher (US Letter / A4) */}
          <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <FileText className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
            {(['letter', 'a4'] as PaperFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                id={`paper-format-${fmt}`}
                onClick={() => setPaperFormat(fmt)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  paperFormat === fmt
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {fmt === 'letter' ? 'US Letter' : 'A4'}
              </button>
            ))}
          </div>

          {/* Template Switcher Pills */}
          <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-800" id="preview-template-switcher">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                id={`template-btn-${t.id}`}
                title={t.description}
                onClick={() => switchTemplate(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  resume.templateId === t.id
                    ? 'bg-brand-600 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          {/* Accent Color Palette */}
          <div className="flex items-center space-x-1.5 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-800" id="styling-accent-palette">
            <Palette className="w-3.5 h-3.5 text-slate-400" />
            {['#0c8ee9', '#10b981', '#6366f1', '#f59e0b', '#0f172a', '#e11d48'].map((color) => (
              <button
                key={color}
                type="button"
                id={`styling-color-${color.replace('#', '')}`}
                onClick={() => handleColorChange(color)}
                className={`w-4 h-4 rounded-full transition-transform ${
                  resume.styling?.primaryColor === color ? 'ring-2 ring-white scale-110' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
                title={`Set accent color ${color}`}
              />
            ))}
            <input
              type="color"
              id="styling-color-custom"
              value={resume.styling?.primaryColor || '#0c8ee9'}
              onChange={(e) => handleColorChange(e.target.value)}
              className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
              title="Custom Accent Color"
            />
          </div>

          {/* Zoom Control */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl px-2 py-1 space-x-2 text-xs">
            <button
              type="button"
              onClick={() => setZoom(Math.max(75, zoom - 10))}
              className="text-slate-400 hover:text-white"
            >
              -
            </button>
            <span className="font-mono text-slate-300">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom(Math.min(130, zoom + 10))}
              className="text-slate-400 hover:text-white"
            >
              +
            </button>
          </div>

          {onSwitchToEditor && (
            <button
              type="button"
              onClick={onSwitchToEditor}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition-colors"
            >
              Customize Sections
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Typography, Spacing & Document Styling Customization Bar */}
      <div
        id="preview-styling-toolbar"
        className="no-print flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-900/80 border border-slate-800 rounded-xl text-xs"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Font Family Selector */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] font-medium text-slate-400">Typography:</span>
            {([
              { id: 'sans', label: 'Sans (Inter)' },
              { id: 'serif', label: 'Serif (Merriweather)' },
              { id: 'mono', label: 'Mono (JetBrains)' }
            ] as const).map((font) => (
              <button
                key={font.id}
                type="button"
                id={`styling-font-${font.id}`}
                onClick={() => updateStyling({ fontFamily: font.id })}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  (resume.styling?.fontFamily || 'sans') === font.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {font.label}
              </button>
            ))}
          </div>

          {/* Font Size Switcher */}
          <div className="flex items-center space-x-1.5 border-l border-slate-800 pl-3">
            <span className="text-[11px] font-medium text-slate-400">Size:</span>
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                id={`styling-font-size-${sz}`}
                onClick={() => updateStyling({ fontSize: sz })}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold uppercase transition-colors ${
                  (resume.styling?.fontSize || 'md') === sz
                    ? 'bg-brand-600 text-white shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Page Margins Switcher */}
          <div className="flex items-center space-x-1.5 border-l border-slate-800 pl-3">
            <span className="text-[11px] font-medium text-slate-400">Margins:</span>
            {(['compact', 'normal', 'spacious'] as const).map((mg) => (
              <button
                key={mg}
                type="button"
                id={`styling-margins-${mg}`}
                onClick={() => updateStyling({ margins: mg })}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium capitalize transition-colors ${
                  (resume.styling?.margins || 'normal') === mg
                    ? 'bg-brand-600 text-white shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {mg}
              </button>
            ))}
          </div>
        </div>

        {/* Show / Hide Icons Toggle */}
        <button
          type="button"
          id="styling-toggle-icons"
          onClick={() => updateStyling({ showIcons: resume.styling?.showIcons === false })}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
            resume.styling?.showIcons !== false
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}
        >
          {resume.styling?.showIcons !== false ? 'Contact Icons: Visible' : 'Contact Icons: Hidden'}
        </button>
      </div>

      {/* Live Paper Canvas */}
      <div
        id="resume-preview-canvas-shell"
        className="flex justify-center p-4 sm:p-8 bg-slate-900/60 rounded-2xl border border-slate-800/80 overflow-x-auto custom-scrollbar"
      >
        <div
          ref={previewRef}
          id="resume-document-paper"
          data-paper-format={paperFormat}
          data-template-id={resume.templateId}
          data-font-family={resume.styling?.fontFamily || 'sans'}
          data-font-size={resume.styling?.fontSize || 'md'}
          data-margins={resume.styling?.margins || 'normal'}
          className={`w-full bg-white text-slate-900 shadow-2xl rounded-sm ${paperPaddingClass} ${layoutSpec.paperGapClass} select-text transition-transform duration-200 relative break-words`}
          style={{
            width: `${paperDims.widthPx}px`,
            maxWidth: `${paperDims.widthPx}px`,
            minHeight: `${paperDims.heightPx}px`,
            fontSize: fontSizePx,
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'top center',
            marginBottom: zoom > 100 ? `${Math.round(paperDims.heightPx * ((zoom - 100) / 100))}px` : undefined,
            fontFamily:
              resume.styling?.fontFamily === 'serif'
                ? 'Merriweather, Georgia, serif'
                : resume.styling?.fontFamily === 'mono'
                ? 'JetBrains Mono, monospace'
                : 'Inter, sans-serif'
          }}
        >
          {/* Visual Page 1 Break Indicator when content overflows a single sheet */}
          {hasPageOverflow && (
            <div
              className="no-print absolute left-0 right-0 border-t-2 border-dashed border-amber-500/70 pointer-events-none flex justify-end pr-3"
              style={{ top: `${paperDims.heightPx}px` }}
            >
              <span className="-mt-2.5 px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded border border-amber-300 shadow-sm">
                Page 1 Break ({paperFormat === 'letter' ? '11in' : '297mm'})
              </span>
            </div>
          )}
          {/* Header Block */}
          <div
            className={`${layoutSpec.headerAlignClass} space-y-1.5 ${layoutSpec.headerContainerClass}`}
            style={
              resume.templateId === 'modern-engineering'
                ? { borderLeftColor: resume.styling?.primaryColor || '#0c8ee9' }
                : undefined
            }
          >
            <h1
              className="text-2xl md:text-3xl font-bold tracking-tight uppercase"
              style={{ color: resume.styling?.primaryColor || '#0c8ee9' }}
            >
              {resume.header.fullName || 'YOUR NAME'}
            </h1>
            {resume.header.headline && (
              <p className="text-sm font-semibold text-slate-700 tracking-wide">{resume.header.headline}</p>
            )}
            {/* Contact Info Row respecting permission exposure flags */}
            <div className={`flex flex-wrap ${layoutSpec.contactJustifyClass} items-center gap-3 text-xs text-slate-600 pt-1`}>
              {resume.header.showLocation !== false && resume.header.location && (
                <span className="inline-flex items-center gap-1">
                  {resume.styling?.showIcons !== false && <MapPin className="w-3 h-3 text-slate-500" />}
                  {resume.header.location}
                </span>
              )}
              {resume.header.showPhone !== false && resume.header.phone && (
                <span className="inline-flex items-center gap-1">
                  {resume.styling?.showIcons !== false && <Phone className="w-3 h-3 text-slate-500" />}
                  {resume.header.phone}
                </span>
              )}
              {resume.header.showEmail !== false && resume.header.email && (
                <a
                  href={`mailto:${resume.header.email}`}
                  className="inline-flex items-center gap-1 hover:underline text-slate-700"
                >
                  {resume.styling?.showIcons !== false && <Mail className="w-3 h-3 text-slate-500" />}
                  {resume.header.email}
                </a>
              )}
            </div>

            {/* Social & Professional Links with Clean Labels & Icons */}
            {validLinks.length > 0 && (
              <div className={`flex flex-wrap ${layoutSpec.contactJustifyClass} gap-3.5 text-xs pt-1`} id="preview-header-links">
                {validLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium hover:underline inline-flex items-center space-x-1"
                    style={{ color: resume.styling?.primaryColor || '#0c8ee9' }}
                  >
                    {renderPreviewLinkIcon(link.platform)}
                    <span>{link.label || link.url}</span>
                    <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Dynamically Rendered Active & Non-Empty Sections */}
          {renderableSections.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs italic border border-dashed border-slate-200 rounded-lg">
              All sections are either empty or toggled off. Add content or enable a section in Visual Editor.
            </div>
          ) : (
            renderableSections.map(renderSectionContent)
          )}
        </div>
      </div>
    </div>
  );
};
