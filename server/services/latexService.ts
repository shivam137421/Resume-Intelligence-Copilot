import type { ResumeData, ResumeSectionConfig } from '../../src/types/resume.js';
import {
  getOrderedRenderableSections,
  getEnabledValidLinks,
  formatTimelineDate,
  validateSocialUrl
} from '../../src/utils/defaultResume.js';

export class LatexService {
  /**
   * Escape LaTeX special reserved characters cleanly without corrupting valid macros
   */
  public escapeLatex(str: string = ''): string {
    if (!str) return '';
    return String(str)
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/&/g, '\\&')
      .replace(/%/g, '\\%')
      .replace(/\$/g, '\\$')
      .replace(/#/g, '\\#')
      .replace(/_/g, '\\_')
      .replace(/\{/g, '\\{')
      .replace(/\}/g, '\\}')
      .replace(/~/g, '\\textasciitilde{}')
      .replace(/\^/g, '\\textasciicircum{}');
  }

  /**
   * Generate pdflatex-compatible LaTeX 2e source code from structured ResumeData
   */
  public generateLatex(resume: ResumeData): string {
    const esc = (v: string | undefined) => this.escapeLatex(v || '');
    const renderableSections = getOrderedRenderableSections(resume);

    const renderSection = (section: ResumeSectionConfig): string => {
      switch (section.key) {
        case 'summary':
          return `%-----------SUMMARY-----------\n\\section{${esc(section.title)}}\n\\small{${esc(resume.summary)}}`;

        case 'skills': {
          const activeCats = resume.skills.filter((s) => s.enabled !== false && s.skills.length > 0);
          return `%-----------TECHNICAL SKILLS-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n  \\small{\\item{\n${activeCats
            .map((cat) => `    \\textbf{${esc(cat.category)}:} {${esc(cat.skills.join(', '))}} \\\\`)
            .join('\n')}\n  }}\n\\end{itemize}`;
        }

        case 'experience':
          return `%-----------EXPERIENCE-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.experience
            .map((e) => {
              const dateRange = `${formatTimelineDate(e.startDate)} -- ${
                e.current ? 'Present' : formatTimelineDate(e.endDate)
              }`;
              return `  \\item
    \\textbf{${esc(e.position)}} \\hfill ${esc(dateRange)} \\\\
    \\textit{${esc(e.company)}} \\hfill \\textit{${esc(e.location)}}
    \\begin{itemize}
${e.bullets.map((b) => `      \\item ${esc(b)}`).join('\n')}
    \\end{itemize}`;
            })
            .join('\n')}\n\\end{itemize}`;

        case 'projects':
          return `%-----------PROJECTS-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.projects
            .map((p) => {
              const ghCheck = p.githubUrl ? validateSocialUrl(p.githubUrl) : null;
              const liveCheck = p.liveUrl ? validateSocialUrl(p.liveUrl) : null;
              const ghLink = ghCheck?.isValid ? ` $|$ \\href{${ghCheck.normalizedUrl}}{\\underline{GitHub}}` : '';
              const liveLink = liveCheck?.isValid ? ` $|$ \\href{${liveCheck.normalizedUrl}}{\\underline{Live Demo}}` : '';
              const techText = p.technologies.length ? ` $|$ \\emph{${esc(p.technologies.join(', '))}}` : '';
              const bullets =
                p.bullets && p.bullets.length > 0
                  ? `\n    \\begin{itemize}\n${p.bullets
                      .map((b) => `      \\item ${esc(b)}`)
                      .join('\n')}\n    \\end{itemize}`
                  : '';
              return `  \\item \\textbf{${esc(p.title)}}${techText}${ghLink}${liveLink} \\\\
    ${p.description ? `\\small{\\textit{${esc(p.description)}}}` : ''}${bullets}`;
            })
            .join('\n')}\n\\end{itemize}`;

        case 'education':
          return `%-----------EDUCATION-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.education
            .map((ed) => {
              const dateRange = `${formatTimelineDate(ed.startDate)} -- ${formatTimelineDate(ed.endDate)}`;
              const gpaPart = ed.gpa ? ` (GPA: ${esc(ed.gpa)})` : '';
              const cwPart =
                ed.relevantCoursework && ed.relevantCoursework.length > 0
                  ? ` \\\\\n    \\small{\\textbf{Relevant Coursework:} ${esc(ed.relevantCoursework.join(', '))}}`
                  : '';
              return `  \\item
    \\textbf{${esc(ed.institution)}} \\hfill ${esc(dateRange)} \\\\
    \\textit{${esc(ed.degree)} in ${esc(ed.fieldOfStudy)}${gpaPart}} \\hfill \\textit{${esc(ed.location)}}${cwPart}`;
            })
            .join('\n')}\n\\end{itemize}`;

        case 'certifications':
          return `%-----------CERTIFICATIONS-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${resume.certifications
            .map((c) => {
              const credPart = c.credentialId ? ` [ID: ${esc(c.credentialId)}]` : '';
              const urlCheck = c.credentialUrl ? validateSocialUrl(c.credentialUrl) : null;
              const urlPart = urlCheck?.isValid
                ? ` -- \\href{${urlCheck.normalizedUrl}}{\\underline{Verify}}`
                : '';
              return `  \\small{\\item{\\textbf{${esc(c.name)}} -- ${esc(c.issuer)} (${esc(
                formatTimelineDate(c.date)
              )})${credPart}${urlPart}}}`;
            })
            .join('\n')}\n\\end{itemize}`;

        case 'custom': {
          const targetId = section.customSectionId || section.id;
          const custom = resume.customSections.find((cs) => cs.id === targetId);
          if (!custom) return '';
          return `%-----------CUSTOM SECTION-----------\n\\section{${esc(section.title)}}\n\\begin{itemize}[leftmargin=0.15in, label={}]\n${custom.items
            .map(
              (item) => `  \\item
    \\textbf{${esc(item.title)}}${item.subtitle ? ` -- \\textit{${esc(item.subtitle)}}` : ''}${
                item.date ? ` (${esc(item.date)})` : ''
              } \\\\
    \\begin{itemize}
${item.bullets.map((b) => `      \\item ${esc(b)}`).join('\n')}
    \\end{itemize}`
            )
            .join('\n')}\n\\end{itemize}`;
        }

        default:
          return '';
      }
    };

    const contactParts = [
      resume.header.showPhone !== false && resume.header.phone ? esc(resume.header.phone) : '',
      resume.header.showEmail !== false && resume.header.email
        ? `\\href{mailto:${resume.header.email}}{\\underline{${esc(resume.header.email)}}}`
        : '',
      resume.header.showLocation !== false && resume.header.location ? esc(resume.header.location) : '',
      ...getEnabledValidLinks(resume.header).map(
        (lnk) => `\\href{${lnk.url}}{\\underline{${esc(lnk.label)}}}`
      )
    ].filter(Boolean);

    return `%-------------------------
% Resume in LaTeX - Auto Generated by ResumeSync
% Document: ${esc(resume.title)}
% Candidate: ${esc(resume.header.fullName)}
%-------------------------

\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}

\\pagestyle{fancy}
\\fancyhf{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

\\begin{document}

%----------HEADING----------
\\begin{center}
    \\textbf{\\Huge \\scshape ${esc(resume.header.fullName)}} \\\\ \\vspace{1pt}
    \\small ${contactParts.join(' $|$ ')}
\\end{center}

${renderableSections.map(renderSection).filter(Boolean).join('\n\n')}

\\end{document}
`;
  }
}

export const latexService = new LatexService();
