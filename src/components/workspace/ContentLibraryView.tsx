import React, { useState } from 'react';
import {
  Bookmark,
  Plus,
  Trash2,
  FolderGit2,
  Briefcase,
  Award,
  Search,
  ArrowRightCircle,
  Check,
  ExternalLink,
  Sparkles,
  GraduationCap,
  Layers
} from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import {
  ContentLibraryItem,
  ContentLibraryData,
  ProjectItem,
  ExperienceItem,
  CertificationItem
} from '../../types/resume';
import { generateUUID, deepClone } from '../../utils/defaultResume';

const isProjectPayload = (data: ContentLibraryData): data is ProjectItem => {
  return (
    typeof data === 'object' &&
    data !== null &&
    'title' in data &&
    'technologies' in data &&
    Array.isArray((data as ProjectItem).technologies)
  );
};

const isExperiencePayload = (data: ContentLibraryData): data is ExperienceItem => {
  return (
    typeof data === 'object' &&
    data !== null &&
    'company' in data &&
    'position' in data &&
    'bullets' in data
  );
};

const isCertificationPayload = (data: ContentLibraryData): data is CertificationItem => {
  return (
    typeof data === 'object' &&
    data !== null &&
    'name' in data &&
    'issuer' in data
  );
};

const STARTER_SNIPPETS: Array<{
  category: ContentLibraryItem['category'];
  title: string;
  tags: string[];
  data: ContentLibraryData;
}> = [
  {
    category: 'project',
    title: 'RAG Knowledge Agent with Vector Embeddings',
    tags: ['Python', 'LangChain', 'pgvector', 'Gemini'],
    data: {
      id: 'sample-proj-rag',
      title: 'RAG Knowledge Agent with Vector Embeddings',
      description: 'Built end-to-end retrieval augmented generation pipeline querying internal engineering docs.',
      technologies: ['Python', 'LangChain', 'PostgreSQL', 'pgvector', 'Gemini LLM'],
      bullets: [
        'Engineered hybrid semantic + BM25 search indexing 50,000+ technical markdown specs with sub-180ms retrieval latency.',
        'Integrated citation verification reducing hallucination rate by 64% in internal benchmark evaluation.'
      ],
      githubUrl: 'https://github.com/alexvance/rag-knowledge-agent',
      liveUrl: 'https://rag-agent-demo.vercel.app'
    }
  },
  {
    category: 'experience',
    title: 'PostgreSQL Query Optimization & Caching Layer',
    tags: ['PostgreSQL', 'Redis', 'Performance'],
    data: {
      text: 'Refactored unindexed join queries on 100M+ row user table and deployed Redis write-through cache, cutting p99 latency from 1.8s to 42ms.'
    }
  },
  {
    category: 'certification',
    title: 'Google Cloud Professional Cloud Architect',
    tags: ['GCP', 'Cloud Architecture', 'Security'],
    data: {
      id: 'sample-cert-gcp',
      name: 'Google Cloud Professional Cloud Architect',
      issuer: 'Google Cloud',
      date: '2025-04',
      credentialId: 'GCP-PCA-44102',
      credentialUrl: 'https://cloud.google.com/certification'
    }
  }
];

export const ContentLibraryView: React.FC = () => {
  const { resume, setResume, contentLibrary, addToLibrary, removeFromLibrary } = useResume();
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ContentLibraryItem['category']>('project');
  const [insertedId, setInsertedId] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addToLibrary({
      category: newCategory,
      title: newTitle.trim(),
      data: { text: newTitle.trim() },
      tags: [newCategory]
    });
    setNewTitle('');
  };

  const handleInsertIntoResume = (item: ContentLibraryItem) => {
    if (item.category === 'project') {
      const nextProject: ProjectItem = isProjectPayload(item.data)
        ? { ...deepClone(item.data), id: `proj-${generateUUID()}` }
        : {
            id: `proj-${generateUUID()}`,
            title: item.title,
            description: 'Engineering project imported from Smart Content Library.',
            technologies: item.tags.length > 0 ? item.tags : ['TypeScript', 'React'],
            bullets: [item.title]
          };

      setResume({
        ...resume,
        projects: [...resume.projects, nextProject],
        updatedAt: new Date().toISOString()
      });
    } else if (item.category === 'experience') {
      if (isExperiencePayload(item.data)) {
        const clonedRole: ExperienceItem = {
          ...deepClone(item.data),
          id: `exp-${generateUUID()}`
        };
        setResume({
          ...resume,
          experience: [clonedRole, ...resume.experience],
          updatedAt: new Date().toISOString()
        });
      } else if (resume.experience.length > 0) {
        const updatedExp = [...resume.experience];
        const bulletText =
          typeof item.data === 'object' && item.data !== null && 'text' in item.data
            ? String((item.data as Record<string, unknown>).text)
            : item.title;
        updatedExp[0] = {
          ...updatedExp[0],
          bullets: [...updatedExp[0].bullets, bulletText]
        };
        setResume({ ...resume, experience: updatedExp, updatedAt: new Date().toISOString() });
      }
    } else if (item.category === 'certification') {
      const nextCert: CertificationItem = isCertificationPayload(item.data)
        ? { ...deepClone(item.data), id: `cert-${generateUUID()}` }
        : {
            id: `cert-${generateUUID()}`,
            name: item.title,
            issuer: 'Certified Authority',
            date: new Date().toISOString().slice(0, 7)
          };
      setResume({
        ...resume,
        certifications: [...resume.certifications, nextCert],
        updatedAt: new Date().toISOString()
      });
    } else {
      setResume({
        ...resume,
        customSections: [
          ...resume.customSections,
          {
            id: `cs-${generateUUID()}`,
            title: 'Achievements & Highlights',
            enabled: true,
            items: [
              {
                id: `csi-${generateUUID()}`,
                title: item.title,
                bullets: [item.title]
              }
            ]
          }
        ],
        updatedAt: new Date().toISOString()
      });
    }

    setInsertedId(item.id);
    setTimeout(() => setInsertedId(null), 2000);
  };

  const filteredItems = contentLibrary.filter((item) => {
    const matchesCat = filter === 'all' || item.category === filter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const renderCategoryIcon = (category: ContentLibraryItem['category']) => {
    switch (category) {
      case 'project':
        return <FolderGit2 className="w-3.5 h-3.5 text-purple-400" />;
      case 'experience':
        return <Briefcase className="w-3.5 h-3.5 text-emerald-400" />;
      case 'certification':
        return <Award className="w-3.5 h-3.5 text-amber-400" />;
      case 'education':
        return <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />;
      default:
        return <Layers className="w-3.5 h-3.5 text-brand-400" />;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto max-w-5xl mx-auto w-full space-y-6 text-slate-100 pb-8" id="content-library-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Bookmark className="w-5 h-5 text-amber-400" />
            <span>Personal Smart Content Library</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Store modular career accomplishments, engineering projects, and certifications for one-click reuse across targeted resume variants.
          </p>
        </div>
        <span
          className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-mono shrink-0"
          id="library-total-count"
        >
          {contentLibrary.length} saved items
        </span>
      </div>

      {/* Add Snippet Form */}
      <form
        onSubmit={handleAdd}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
        id="library-add-form"
      >
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as ContentLibraryItem['category'])}
          className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
          id="library-new-category"
        >
          <option value="project">Project</option>
          <option value="experience">Work Experience</option>
          <option value="certification">Certification</option>
          <option value="education">Education</option>
          <option value="achievement">Achievement</option>
        </select>

        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add reusable title or accomplishment snippet..."
          className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
          id="library-new-title-input"
        />

        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center space-x-1 shrink-0"
          id="library-add-submit-btn"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Save Snippet</span>
        </button>
      </form>

      {/* Filters & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div className="flex space-x-1.5 overflow-x-auto no-scrollbar">
          {['all', 'project', 'experience', 'certification', 'achievement'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-colors whitespace-nowrap ${
                filter === cat
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
              id={`library-filter-${cat}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved library..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
            id="library-search-input"
          />
        </div>
      </div>

      {/* Saved Items List */}
      <div className="space-y-3" id="library-items-list">
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl space-y-2 text-xs text-slate-400">
            <Bookmark className="w-6 h-6 text-slate-600 mx-auto" />
            <p className="font-medium text-slate-300">No saved items match your current filter.</p>
            <p>
              Click <strong className="text-amber-300">"Save to Library"</strong> on any Experience, Project, or Certification in the Visual Editor to store it here permanently.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const projectData = isProjectPayload(item.data) ? item.data : null;
            const certData = isCertificationPayload(item.data) ? item.data : null;

            return (
              <div
                key={item.id}
                className="p-4 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs transition-colors"
                id={`library-item-card-${item.id}`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/20 font-bold text-[10px] capitalize">
                      {renderCategoryIcon(item.category)}
                      <span>{item.category}</span>
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Saved {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    {projectData?.githubUrl && (
                      <a
                        href={projectData.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[10px] text-brand-400 hover:underline"
                      >
                        GitHub <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                    {projectData?.liveUrl && (
                      <a
                        href={projectData.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[10px] text-emerald-400 hover:underline"
                      >
                        Live Demo <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>

                  <p className="text-slate-100 font-semibold text-sm leading-snug">{item.title}</p>

                  {projectData?.description && (
                    <p className="text-slate-400 text-xs">{projectData.description}</p>
                  )}
                  {certData && (
                    <p className="text-slate-400 text-xs">
                      Issued by {certData.issuer} ({certData.date})
                    </p>
                  )}

                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {item.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded border border-slate-700"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleInsertIntoResume(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-all ${
                      insertedId === item.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-brand-600 hover:bg-brand-500 text-white'
                    }`}
                    id={`library-insert-btn-${item.id}`}
                  >
                    {insertedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Inserted!</span>
                      </>
                    ) : (
                      <>
                        <ArrowRightCircle className="w-3.5 h-3.5" />
                        <span>Insert into Resume</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromLibrary(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 border border-slate-800"
                    title="Delete from Library"
                    id={`library-delete-btn-${item.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Starter Career Snippets (1-Click Save & Reuse) */}
      <div className="pt-4 border-t border-slate-800 space-y-3" id="library-starter-snippets">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
          <Sparkles className="w-4 h-4 text-brand-400" />
          <span>Starter Modular Snippets (Save to Your Library)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {STARTER_SNIPPETS.map((snippet, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2 text-xs flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-500/10 text-brand-300 border border-brand-500/20">
                  {snippet.category}
                </span>
                <h4 className="font-semibold text-white">{snippet.title}</h4>
                <div className="flex flex-wrap gap-1">
                  {snippet.tags.map((t) => (
                    <span key={t} className="text-[10px] px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => addToLibrary(snippet)}
                className="mt-2 w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium flex items-center justify-center space-x-1 transition-colors border border-slate-700"
              >
                <Bookmark className="w-3 h-3 text-amber-400" />
                <span>Add to My Library</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
