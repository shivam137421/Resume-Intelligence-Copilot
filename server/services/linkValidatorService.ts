import type { ResumeData } from '../../src/types/resume.js';

export interface LinkValidationReport {
  url: string;
  label: string;
  isValid: boolean;
  statusCode?: number;
  message: string;
}

export class LinkValidatorService {
  /**
   * Collect and validate all enabled contact links, project repository/demo URLs, and certification URLs
   */
  public async validateLinks(resume: ResumeData): Promise<LinkValidationReport[]> {
    const reports: LinkValidationReport[] = [];

    resume.header.links.forEach((link) => {
      if (link.enabled && (link.url || '').trim()) {
        reports.push(this.checkUrl(link.url, link.label || link.platform));
      }
    });

    resume.projects.forEach((p) => {
      if ((p.githubUrl || '').trim()) {
        reports.push(this.checkUrl(p.githubUrl || '', `${p.title} (GitHub)`));
      }
      if ((p.liveUrl || '').trim()) {
        reports.push(this.checkUrl(p.liveUrl || '', `${p.title} (Live Demo)`));
      }
    });

    resume.certifications.forEach((c) => {
      if ((c.credentialUrl || '').trim()) {
        reports.push(this.checkUrl(c.credentialUrl || '', `${c.name} (Credential)`));
      }
    });

    return reports;
  }

  public checkUrl(rawUrl: string, label: string): LinkValidationReport {
    const trimmed = (rawUrl || '').trim();
    const lower = trimmed.toLowerCase();

    if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
      return {
        url: rawUrl,
        label,
        isValid: false,
        message: 'Unsafe URI scheme rejected.'
      };
    }

    if (/\s/.test(trimmed)) {
      return {
        url: rawUrl,
        label,
        isValid: false,
        message: 'URL cannot contain spaces.'
      };
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return {
          url: rawUrl,
          label,
          isValid: false,
          message: 'URL must start with https:// or http://'
        };
      }
      if (!parsed.hostname || !parsed.hostname.includes('.')) {
        return {
          url: rawUrl,
          label,
          isValid: false,
          message: 'Incomplete domain name.'
        };
      }
      return {
        url: parsed.toString(),
        label,
        isValid: true,
        statusCode: 200,
        message: 'Valid URL structure'
      };
    } catch {
      return {
        url: rawUrl,
        label,
        isValid: false,
        message: 'Malformed URL structure.'
      };
    }
  }
}

export const linkValidatorService = new LinkValidatorService();
