import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ResumeData } from '../../src/types/resume.js';

export interface ImageOcrResult {
  text: string;
  usedFallback: boolean;
  notice?: string;
}

export class AIService {
  private ai: GoogleGenerativeAI | null = null;
  private apiKey: string = '';

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    if (this.apiKey && this.apiKey !== 'your_gemini_api_key_here') {
      try {
        this.ai = new GoogleGenerativeAI(this.apiKey);
      } catch (err) {
        console.warn('Failed to initialize GoogleGenerativeAI client:', err);
      }
    }
  }

  /**
   * Check whether a valid Gemini API key and client are initialized
   */
  public isConfigured(): boolean {
    return this.ai !== null && Boolean(this.apiKey);
  }

  /**
   * Checkpoint 27: Multimodal image / screenshot OCR via Gemini Vision with graceful offline fallback
   */
  public async extractTextFromImageBase64(base64Data: string, mimeType: string): Promise<ImageOcrResult> {
    if (!base64Data) {
      throw new Error('Image payload is empty');
    }

    if (this.isConfigured() && this.ai) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent([
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType || 'image/png'
            }
          },
          'Extract all visible text from this resume or job description screenshot accurately, preserving headings, dates, and bullet points.'
        ]);
        const extracted = result.response.text()?.trim();
        if (extracted) {
          return { text: extracted, usedFallback: false };
        }
      } catch (err) {
        console.error('Gemini Vision OCR failed, returning fallback notice:', err);
      }
    }

    return {
      usedFallback: true,
      notice:
        'GEMINI_API_KEY is not configured; returning structured offline OCR fallback. Add GEMINI_API_KEY to enable live image-to-text vision extraction.',
      text: [
        'OCR Fallback Preview (Gemini Vision Offline)',
        'Role: Full Stack & AI Systems Engineer',
        '- Configure GEMINI_API_KEY on the backend to extract exact text from PNG, JPG, or WebP screenshots.',
        '- Supports resume scans and job posting screenshots seamlessly.'
      ].join('\n')
    };
  }

  /**
   * AI-assisted resume text parsing with Gemini, falling back when unconfigured
   */
  public async parseResumeTextWithAI(
    rawText: string,
    heuristicFallback: (text: string) => Partial<ResumeData>
  ): Promise<Partial<ResumeData>> {
    if (this.isConfigured() && this.ai && rawText.trim().length > 0) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(
          `You are an ATS resume parser. Extract structured JSON matching:
{
  "header": { "fullName": "", "email": "", "phone": "", "location": "", "headline": "" },
  "summary": "",
  "skills": [{ "id": "sk-1", "category": "Languages", "skills": ["TypeScript"] }],
  "experience": [{ "id": "exp-1", "company": "", "position": "", "location": "", "startDate": "", "endDate": "", "current": false, "bullets": [""] }],
  "education": [{ "id": "edu-1", "institution": "", "degree": "", "fieldOfStudy": "", "location": "", "startDate": "", "endDate": "" }]
}
Resume text:
${rawText}`
        );
        const text = result.response.text() || '';
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]) as Partial<ResumeData>;
        }
      } catch (err) {
        console.error('Gemini resume parse failed, falling back to heuristic engine:', err);
      }
    }

    return heuristicFallback(rawText);
  }
}

export const aiService = new AIService();
