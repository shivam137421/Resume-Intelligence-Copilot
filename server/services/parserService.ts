import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import type { ResumeData, SkillCategory, ExperienceItem, EducationItem } from '../../src/types/resume.js';
import { aiService } from './aiService.js';

export interface ExtractedDocument {
  text: string;
  metadata?: {
    pageCount?: number;
    fileType?: string;
    usedFallback?: boolean;
    notice?: string;
  };
}

export class ParserService {
  /**
   * Extract plain text from a PDF buffer using pdf-parse
   */
  public async extractFromPdf(buffer: Buffer): Promise<ExtractedDocument> {
    if (!buffer || buffer.length === 0) {
      throw new Error('Uploaded PDF file is empty');
    }
    try {
      const data = await pdfParse(buffer);
      return {
        text: data.text || '',
        metadata: {
          pageCount: data.numpages,
          fileType: 'pdf'
        }
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse PDF document: ${message}`);
    }
  }

  /**
   * Extract plain text from a DOCX buffer using mammoth
   */
  public async extractFromDocx(buffer: Buffer): Promise<ExtractedDocument> {
    if (!buffer || buffer.length === 0) {
      throw new Error('Uploaded DOCX file is empty');
    }
    try {
      const result = await mammoth.extractRawText({ buffer });
      return {
        text: result.value || '',
        metadata: {
          fileType: 'docx'
        }
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse DOCX document: ${message}`);
    }
  }

  /**
   * Extract plain text from UTF-8 TXT or Markdown resume buffer
   */
  public extractFromText(buffer: Buffer): ExtractedDocument {
    if (!buffer || buffer.length === 0) {
      throw new Error('Uploaded text file is empty');
    }
    return {
      text: buffer.toString('utf-8'),
      metadata: {
        fileType: 'txt'
      }
    };
  }

  /**
   * Checkpoint 27: Extract text from PNG / JPG / JPEG / WebP screenshot via Gemini Vision OCR
   */
  public async extractFromImage(buffer: Buffer, mimeType: string): Promise<ExtractedDocument> {
    if (!buffer || buffer.length === 0) {
      throw new Error('Uploaded image file is empty');
    }
    const normalizedMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/png';
    const base64Data = buffer.toString('base64');
    const ocrResult = await aiService.extractTextFromImageBase64(base64Data, normalizedMime);

    return {
      text: ocrResult.text,
      metadata: {
        fileType: normalizedMime.split('/')[1] || 'image',
        usedFallback: ocrResult.usedFallback,
        notice: ocrResult.notice
      }
    };
  }

  /**
   * Normalize line endings and collapse excessive blank lines
   */
  public cleanText(text: string): string {
    return (text || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /**
   * Deterministic heuristic structure parser converting plain extracted resume text into Partial<ResumeData>
   */
  public heuristicParseResume(rawText: string): Partial<ResumeData> {
    const cleaned = this.cleanText(rawText);
    const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

    const emailMatch = cleaned.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = cleaned.match(/(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);

    const techCatalog = [
      'TypeScript',
      'JavaScript',
      'Python',
      'Go',
      'Rust',
      'Java',
      'C++',
      'React',
      'Next.js',
      'Node.js',
      'Express',
      'PostgreSQL',
      'Supabase',
      'MongoDB',
      'Redis',
      'Docker',
      'Kubernetes',
      'AWS',
      'GraphQL',
      'Tailwind CSS'
    ];
    const lowerText = cleaned.toLowerCase();
    const matchedSkills = techCatalog.filter((tech) => lowerText.includes(tech.toLowerCase()));

    const skills: SkillCategory[] =
      matchedSkills.length > 0
        ? [
            {
              id: `sk-parsed-${Date.now()}`,
              category: 'Extracted Skills',
              skills: matchedSkills,
              enabled: true
            }
          ]
        : [];

    // Extract bullet points from lines starting with -, *, or •
    const bulletLines = lines
      .filter((line) => /^[-*•]\s+/.test(line))
      .map((line) => line.replace(/^[-*•]\s+/, '').trim())
      .filter(Boolean);

    const experience: ExperienceItem[] =
      bulletLines.length > 0
        ? [
            {
              id: `exp-parsed-${Date.now()}`,
              company: lines.find((l) => /inc|corp|llc|labs|systems|technologies/i.test(l)) || 'Previous Employer',
              position:
                lines.find((l) => /engineer|developer|architect|lead|manager|intern/i.test(l)) ||
                'Software Engineer',
              location: '',
              startDate: '2023-01',
              endDate: 'Present',
              current: true,
              bullets: bulletLines.slice(0, 6)
            }
          ]
        : [];

    const eduLine = lines.find((l) => /university|institute|college|b\.?s\.?|m\.?s\.?|bachelor|master/i.test(l));
    const education: EducationItem[] = eduLine
      ? [
          {
            id: `edu-parsed-${Date.now()}`,
            institution: eduLine,
            degree: /master|m\.?s\.?/i.test(eduLine) ? 'M.S.' : 'B.S.',
            fieldOfStudy: /computer|software|data/i.test(cleaned) ? 'Computer Science' : 'Engineering',
            location: '',
            startDate: '2019-08',
            endDate: '2023-05'
          }
        ]
      : [];

    const firstCandidateLine = lines[0] && lines[0].length <= 60 ? lines[0] : 'Parsed Candidate';

    return {
      header: {
        fullName: firstCandidateLine.replace(/[@|•].*$/, '').trim() || 'Parsed Candidate',
        email: emailMatch ? emailMatch[0] : '',
        phone: phoneMatch ? phoneMatch[0].trim() : '',
        location: '',
        headline:
          lines[1] && lines[1] !== emailMatch?.[0] && lines[1].length <= 90 ? lines[1] : 'Software Engineer',
        links: []
      },
      summary: lines.slice(0, 4).join(' ').slice(0, 320),
      skills,
      experience,
      education
    };
  }
}

export const parserService = new ParserService();
