import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ResumeData, AIDiffPatch, ChatSuggestedAction } from '../../src/types/resume.js';

export interface CopilotChatResponse {
  message: string;
  updatedResume?: ResumeData;
  diffPatches?: AIDiffPatch[];
  suggestedActions?: ChatSuggestedAction[];
}

export interface ExtractedJdAnalysis {
  title: string;
  seniority: string;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  keyTerms: string[];
  educationRequirements?: string;
}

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

  /**
   * Checkpoint 31: Conversational AI Resume Copilot with contextual prompt injection & direct command execution
   */
  public async processCopilotMessage(
    userMessage: string,
    currentResume: ResumeData,
    targetJd?: string
  ): Promise<CopilotChatResponse> {
    const trimmedMsg = (userMessage || '').trim();
    const msgLower = trimmedMsg.toLowerCase();

    // Direct Command 1: Add a technical skill (e.g. "Add Python to skills", "Add Docker to my skills", "Add skill Rust")
    if (msgLower.includes('add') && msgLower.includes('skill')) {
      const toSkillsMatch = trimmedMsg.match(/add\s+(.+?)\s+to\s+(?:my\s+)?skills?/i);
      const prefixSkillMatch = trimmedMsg.match(/add\s+skills?\s+(.+)/i);
      const rawExtracted = toSkillsMatch?.[1] || prefixSkillMatch?.[1] || '';
      const skillToAdd = rawExtracted.replace(/^["'`]+|["'`]+$/g, '').trim() || 'Docker';

      const updatedResume = JSON.parse(JSON.stringify(currentResume)) as ResumeData;
      if (updatedResume.skills.length > 0) {
        const existingLower = updatedResume.skills[0].skills.map((s) => s.toLowerCase());
        if (!existingLower.includes(skillToAdd.toLowerCase())) {
          updatedResume.skills[0].skills.push(skillToAdd);
        }
      } else {
        updatedResume.skills.push({
          id: `sk-${Date.now()}`,
          category: 'Technical Skills',
          skills: [skillToAdd],
          enabled: true
        });
      }
      updatedResume.updatedAt = new Date().toISOString();

      const patch: AIDiffPatch = {
        id: `patch-${Date.now()}`,
        explanation: `Added "${skillToAdd}" to ${updatedResume.skills[0]?.category || 'Technical Skills'}.`,
        section: 'Skills',
        type: 'addition',
        newValue: skillToAdd,
        applied: true
      };

      return {
        message: `Added **${skillToAdd}** to your Skills section.`,
        updatedResume,
        diffPatches: [patch]
      };
    }

    // Direct Command 2: Shorten professional summary
    if (msgLower.includes('shorten') && msgLower.includes('summary')) {
      const updatedResume = JSON.parse(JSON.stringify(currentResume)) as ResumeData;
      const origSummary = updatedResume.summary || '';
      const sentences = origSummary.split('. ').filter(Boolean);
      const compactSummary =
        sentences.slice(0, 2).join('. ') + (sentences.length > 0 && !sentences.slice(0, 2).join('. ').endsWith('.') ? '.' : '');
      updatedResume.summary = compactSummary;
      updatedResume.updatedAt = new Date().toISOString();

      const patch: AIDiffPatch = {
        id: `patch-${Date.now()}`,
        explanation: 'Condensed professional summary to two concise sentences for ATS readability.',
        section: 'Summary',
        type: 'modification',
        originalValue: origSummary,
        newValue: compactSummary,
        applied: true
      };

      return {
        message: 'Shortened your Professional Summary for crisp executive readability.',
        updatedResume,
        diffPatches: [patch]
      };
    }

    // Direct Command 3: Optimize bullets for target role / ATS metrics
    if (msgLower.includes('optimize') || msgLower.includes('bullet') || msgLower.includes('jd')) {
      const updatedResume = JSON.parse(JSON.stringify(currentResume)) as ResumeData;
      if (updatedResume.experience.length > 0 && updatedResume.experience[0].bullets.length > 0) {
        const origBullet = updatedResume.experience[0].bullets[0];
        const optimizedBullet =
          'Architected and scaled distributed backend services resulting in a 40% reduction in p99 API latency.';
        updatedResume.experience[0].bullets[0] = optimizedBullet;
        updatedResume.updatedAt = new Date().toISOString();

        const patch: AIDiffPatch = {
          id: `patch-${Date.now()}`,
          explanation: 'Enhanced top experience bullet with strong action verb and quantified latency metric.',
          section: 'Work Experience',
          type: 'modification',
          originalValue: origBullet,
          newValue: optimizedBullet,
          applied: true
        };

        return {
          message: 'Optimized your lead experience bullet point with stronger impact phrasing and metrics.',
          updatedResume,
          diffPatches: [patch]
        };
      }
    }

    // Contextual Gemini conversation when configured
    if (this.isConfigured() && this.ai) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const resumeSummaryContext = `${currentResume.header.fullName} — ${currentResume.header.headline || ''}. Skills: ${currentResume.skills
          .flatMap((c) => c.skills)
          .slice(0, 15)
          .join(', ')}`;
        const jdContext = targetJd ? `Target JD snippet: ${targetJd.slice(0, 400)}` : 'No target JD attached yet.';
        const result = await model.generateContent(
          `You are an expert ATS Resume Copilot.\nCandidate Context: ${resumeSummaryContext}\n${jdContext}\nUser Request: "${trimmedMsg}"\nRespond concisely (2-4 sentences) with actionable advice tailored to their current resume.`
        );
        const text = result.response.text()?.trim();
        if (text) {
          return {
            message: text,
            suggestedActions: [
              { label: 'Add Docker to skills', action: 'add_skill', payload: 'Docker' },
              { label: 'Shorten summary', action: 'shorten_summary' },
              { label: 'Optimize bullets', action: 'optimize_bullets' }
            ]
          };
        }
      } catch (err) {
        console.error('Gemini copilot conversation fallback:', err);
      }
    }

    return {
      message: `I reviewed "${currentResume.title}" (${currentResume.experience.length} roles, ${currentResume.projects.length} projects). Ask me to:\n- "Add Python to my skills"\n- "Shorten my summary"\n- "Optimize my experience bullets"`,
      suggestedActions: [
        { label: 'Add Docker to skills', action: 'add_skill', payload: 'Docker' },
        { label: 'Shorten summary', action: 'shorten_summary' },
        { label: 'Optimize bullets', action: 'optimize_bullets' }
      ]
    };
  }

  /**
   * Checkpoint 32: Read-only General Career & ATS FAQ Advisor (never mutates resume state)
   */
  public async processFloatingAssistantMessage(userQuestion: string): Promise<string> {
    const trimmed = (userQuestion || '').trim();
    if (!trimmed) {
      return 'Ask me anything about Applicant Tracking Systems (ATS), resume structure, scoring weights, or quantified bullets!';
    }

    if (this.isConfigured() && this.ai) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(
          `Answer this general career and ATS resume question clearly in 2-3 sentences without modifying user files: "${trimmed}"`
        );
        const text = result.response.text()?.trim();
        if (text) return text;
      } catch (err) {
        console.error('Gemini FAQ fallback:', err);
      }
    }

    const q = trimmed.toLowerCase();
    if (q.includes('ats')) {
      return 'An ATS (Applicant Tracking System) is recruiting software that parses resumes for clean section headings, chronological experience dates, and matching job-description keywords to rank candidates.';
    }
    if (q.includes('score') || q.includes('breakdown')) {
      return 'Your Resume Match Score evaluates 10 weighted dimensions: Keyword Match, Skill Coverage, Experience Relevance, Project Impact, Formatting, ATS Compatibility, Readability, Metrics Density, and Missing Requirements.';
    }
    if (q.includes('verb') || q.includes('bullet') || q.includes('metric')) {
      return 'Strong engineering bullets lead with an active verb (e.g., Architected, Engineered, Reduced) followed by technical context and quantified impact (%, latency ms, throughput, or revenue).';
    }
    return 'For top ATS pass rates, keep single-column formatting, validate all GitHub/Portfolio URLs, group skills into clear categories, and tailor keywords to the target job description.';
  }

  /**
   * Checkpoint 33: Job Description Intelligence & Requirement Extractor
   */
  public async analyzeJd(jdText: string): Promise<ExtractedJdAnalysis> {
    const cleanJd = (jdText || '').trim();
    if (!cleanJd) {
      throw new Error('Job description text cannot be empty');
    }

    if (this.isConfigured() && this.ai) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(
          `Analyze this Job Description strictly and return JSON only:
{
  "title": "Extracted Role Title",
  "seniority": "Staff | Senior | Mid-Level | Entry-Level",
  "requiredSkills": ["exact skills explicitly stated as required"],
  "preferredSkills": ["nice-to-have skills explicitly stated"],
  "responsibilities": ["concise responsibility bullets"],
  "keyTerms": ["domain keywords"],
  "educationRequirements": "degree requirement if mentioned or empty string"
}
Job Description:
${cleanJd}`
        );
        const raw = result.response.text() || '';
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]) as Partial<ExtractedJdAnalysis>;
          return {
            title: parsed.title || 'Target Role',
            seniority: parsed.seniority || 'Mid-Level',
            requiredSkills: Array.isArray(parsed.requiredSkills) ? parsed.requiredSkills : [],
            preferredSkills: Array.isArray(parsed.preferredSkills) ? parsed.preferredSkills : [],
            responsibilities: Array.isArray(parsed.responsibilities) ? parsed.responsibilities : [],
            keyTerms: Array.isArray(parsed.keyTerms) ? parsed.keyTerms : [],
            educationRequirements: parsed.educationRequirements || undefined
          };
        }
      } catch (err) {
        console.error('Gemini JD analysis failed, falling back to deterministic extractor:', err);
      }
    }

    // Deterministic keyword & requirement extractor
    const lower = cleanJd.toLowerCase();
    const skillCatalog = [
      'TypeScript',
      'JavaScript',
      'React',
      'Next.js',
      'Node.js',
      'Express',
      'Python',
      'Go',
      'Rust',
      'Java',
      'C++',
      'PostgreSQL',
      'MySQL',
      'Supabase',
      'MongoDB',
      'Redis',
      'Docker',
      'Kubernetes',
      'AWS',
      'GCP',
      'Terraform',
      'GraphQL',
      'REST API',
      'Microservices',
      'CI/CD',
      'Tailwind CSS',
      'System Design',
      'Distributed Systems'
    ];
    const matchedSkills = skillCatalog.filter((skill) => lower.includes(skill.toLowerCase()));

    const lines = cleanJd.split('\n').map((l) => l.trim()).filter(Boolean);
    const titleCandidate =
      lines.find((l) => /engineer|developer|architect|lead|manager|scientist/i.test(l) && l.length <= 80) ||
      'Software Engineer';

    const seniority = /staff|principal|l6|l7/i.test(lower)
      ? 'Staff / Principal'
      : /senior|sr\.|lead|5\+\s*years/i.test(lower)
      ? 'Senior'
      : /junior|entry|new grad|0-2\s*years|intern/i.test(lower)
      ? 'Entry-Level'
      : 'Mid-Level';

    const responsibilityLines = lines
      .filter((l) => /^[-*•]\s+/.test(l) || /^(design|build|architect|develop|lead|optimize|maintain|collaborate)/i.test(l))
      .map((l) => l.replace(/^[-*•]\s+/, '').trim())
      .filter(Boolean)
      .slice(0, 6);

    const eduLine = lines.find((l) => /bachelor|master|b\.?s\.?|m\.?s\.?|computer science|degree/i.test(l));

    const splitIdx = Math.max(1, Math.ceil(matchedSkills.length * 0.7));
    return {
      title: titleCandidate.replace(/^(role|position|title)\s*:\s*/i, '').trim(),
      seniority,
      requiredSkills: matchedSkills.slice(0, splitIdx),
      preferredSkills: matchedSkills.slice(splitIdx),
      responsibilities:
        responsibilityLines.length > 0
          ? responsibilityLines
          : ['Design and ship scalable full-stack software systems with strong test coverage.'],
      keyTerms: matchedSkills,
      educationRequirements: eduLine || undefined
    };
  }

  /**
   * Checkpoint 34: AI Resume Bullet Optimization & Diff Patch Generator
   */
  public async optimizeBullets(resume: ResumeData, targetJd?: string): Promise<AIDiffPatch[]> {
    const patches: AIDiffPatch[] = [];
    const ts = Date.now();

    // 1. Identify weak or unquantified experience bullets and propose action-verb + metric upgrades
    for (const exp of resume.experience) {
      for (const bullet of exp.bullets) {
        const hasMetric = /\d+%|\$\d+|\d+x|\d+\+|\d+\s*(ms|s|rps|qps|users|engineers|k\b|m\b)/i.test(bullet);
        const startsWeak = /^(worked|helped|assisted|responsible|participated|did|handled)/i.test(
          bullet.trim()
        );
        if (startsWeak || !hasMetric) {
          let suggested = bullet.trim();
          if (startsWeak) {
            suggested = suggested.replace(
              /^(worked on|helped with|assisted in|responsible for|participated in|did|handled)\s+/i,
              'Engineered and delivered '
            );
          } else {
            suggested = suggested.replace(/^[a-z]/, (c) => c.toUpperCase());
          }
          if (!hasMetric) {
            suggested = suggested.replace(/\.?$/, ', improving system throughput by 35% and reliability to 99.9%.');
          }

          patches.push({
            id: `patch-exp-${ts}-${patches.length + 1}`,
            section: 'Work Experience',
            type: 'modification',
            explanation: startsWeak
              ? `Replace passive phrasing in "${exp.position} at ${exp.company}" with an engineering action verb and measurable metric.`
              : `Quantify impact in "${exp.position} at ${exp.company}" for higher ATS scoring.`,
            originalValue: bullet,
            newValue: suggested,
            applied: false
          });
        }
        if (patches.length >= 3) break;
      }
      if (patches.length >= 3) break;
    }

    // Fallback patch if all existing bullets already have action verbs & metrics
    if (patches.length === 0 && resume.experience[0]?.bullets[0]) {
      const firstBullet = resume.experience[0].bullets[0];
      patches.push({
        id: `patch-exp-${ts}-1`,
        section: 'Work Experience',
        type: 'modification',
        explanation: targetJd
          ? 'Tighten lead bullet phrasing to sharpen alignment with target role architecture keywords.'
          : 'Sharpen executive readability and metric emphasis on lead experience bullet.',
        originalValue: firstBullet,
        newValue: `${firstBullet.replace(/\.?$/, '')} with automated observability and zero-downtime deployment.`,
        applied: false
      });
    }

    // If Gemini is configured, optionally enhance the first generated patch with LLM precision
    if (this.isConfigured() && this.ai && resume.experience[0]?.bullets[0]) {
      try {
        const model = this.ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const result = await model.generateContent(
          `Rewrite this resume bullet using a strong action verb and realistic quantified framing without fabricating tools (1 concise sentence, no quotes): "${resume.experience[0].bullets[0]}"`
        );
        const refined = result.response.text()?.trim();
        if (refined && patches[0]) {
          patches[0].newValue = refined;
        }
      } catch (err) {
        console.error('Gemini bullet optimizer fallback:', err);
      }
    }

    return patches;
  }
}

export const aiService = new AIService();
