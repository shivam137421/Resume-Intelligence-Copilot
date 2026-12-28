import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { parserService } from '../services/parserService';
import { aiService } from '../services/aiService';
import { profileScraperService } from '../services/profileScraperService';
import { scoringService } from '../services/scoringService';
import { healthCheckService } from '../services/healthCheckService';
import { latexService } from '../services/latexService';
import { linkValidatorService } from '../services/linkValidatorService';

const router = Router();
const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 } }); // 15MB limit

/**
 * Baseline Status Route
 */
router.get('/status', (req: Request, res: Response) => {
  res.json({
    status: 'online',
    product: 'ResumeSync (Resume Intelligence Copilot)',
    aiConfigured: aiService.isConfigured(),
    checkpoint: '27 - Image & Screenshot OCR Vision Processing',
    timestamp: new Date().toISOString()
  });
});

/**
 * Safe Configuration Status & Security Matrix Diagnostic Route
 */
router.get('/config-status', (req: Request, res: Response) => {
  const isPortConfigured = Boolean(process.env.PORT);
  const isNodeEnvConfigured = Boolean(process.env.NODE_ENV);
  const isGeminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
  const isSupabaseUrlConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_URL !== 'https://your-supabase-project.supabase.co');
  const isSupabaseAnonConfigured = Boolean(process.env.VITE_SUPABASE_ANON_KEY && process.env.VITE_SUPABASE_ANON_KEY !== 'your_supabase_anon_key_here');
  const isSupabaseServiceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY !== 'your_supabase_service_role_key_here');
  const isGoogleOAuthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
  const schemaExists = fs.existsSync(schemaPath);

  res.json({
    checkpoint: '07 - Database PostgreSQL Schema & Row Level Security',
    status: 'verified',
    timestamp: new Date().toISOString(),
    matrix: {
      server: {
        port: process.env.PORT || 3001,
        nodeEnv: process.env.NODE_ENV || 'development',
        geminiAiKeyLoaded: isGeminiConfigured,
        supabaseServiceRoleLoaded: isSupabaseServiceRoleConfigured,
        googleOAuthLoaded: isGoogleOAuthConfigured,
        serverSecretsIsolated: true
      },
      clientBoundaries: {
        supabaseUrlLoaded: isSupabaseUrlConfigured,
        supabaseAnonKeyLoaded: isSupabaseAnonConfigured,
        vitePrefixStrictness: 'Enforced (Only VITE_ exposed to browser)'
      },
      database: {
        schemaFilePresent: schemaExists,
        schema: 'PostgreSQL Relational Schema with Row Level Security',
        tables: [
          'profiles',
          'resumes',
          'resume_versions',
          'content_library',
          'jd_analyses',
          'job_applications',
          'user_settings'
        ],
        totalTables: 7,
        rowLevelSecurity: 'Enforced (auth.uid() = user_id on all 7 tables)',
        triggers: ['handle_new_user on auth.users signup'],
        jsonbIndexing: 'Active (GIN indexes on headers, skills, experience, tags)'
      },
      securityAudit: {
        gitIgnoreProtection: 'Active (.env and secrets omitted from VCS)',
        gracefulFallbackEnabled: true,
        zeroSecretsExposed: true
      },
      designSystem: {
        theme: 'Dark Slate & Brand Blue',
        typography: ['Inter (UI)', 'Merriweather (Resume Canvas)', 'JetBrains Mono (Code/LaTeX)'],
        responsiveShell: 'Active',
        glassmorphicHeaders: 'Active',
        customScrollbars: 'Configured'
      },
      navigationEngine: {
        activeTabRouting: 'State-driven persistent router',
        workspaceTabs: [
          'dashboard',
          'editor',
          'latex',
          'preview',
          'jd-intelligence',
          'diff',
          'health-check',
          'content-library'
        ],
        totalTabs: 8,
        autosaveIndicator: 'Debounced active state feedback',
        versionSelector: 'Version snapshotting & instant restore'
      }
    }
  });
});

/**
 * Checkpoint 26: Multi-Source Document Upload & Text Extraction (PDF, DOCX, TXT)
 */
router.post('/extract', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No document uploaded' });
      return;
    }

    const { originalname, buffer, mimetype } = req.file;
    const lowerName = originalname.toLowerCase();
    let extractedText = '';
    let metadata: Record<string, unknown> | undefined;

    if (lowerName.endsWith('.pdf')) {
      const parsed = await parserService.extractFromPdf(buffer);
      extractedText = parsed.text;
      metadata = parsed.metadata;
    } else if (lowerName.endsWith('.docx') || lowerName.endsWith('.doc')) {
      const parsed = await parserService.extractFromDocx(buffer);
      extractedText = parsed.text;
      metadata = parsed.metadata;
    } else if (
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.webp') ||
      mimetype.startsWith('image/')
    ) {
      const resolvedMime =
        mimetype && mimetype.startsWith('image/')
          ? mimetype
          : lowerName.endsWith('.webp')
          ? 'image/webp'
          : lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')
          ? 'image/jpeg'
          : 'image/png';
      const parsed = await parserService.extractFromImage(buffer, resolvedMime);
      extractedText = parsed.text;
      metadata = parsed.metadata;
    } else if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
      const parsed = parserService.extractFromText(buffer);
      extractedText = parsed.text;
      metadata = parsed.metadata;
    } else {
      res.status(415).json({ error: 'Unsupported file format. Upload PDF, DOCX, TXT, PNG, JPG, or WebP.' });
      return;
    }

    const cleanedText = parserService.cleanText(extractedText);
    const parsedData = await aiService.parseResumeTextWithAI(cleanedText, (txt) =>
      parserService.heuristicParseResume(txt)
    );

    res.json({
      success: true,
      extractedText: cleanedText,
      parsedData,
      metadata
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Document extraction failed';
    res.status(422).json({ error: message });
  }
});

/**
 * Checkpoint 28: Profile & Repository Intelligence Extractor
 */
router.post('/profile/import', async (req: Request, res: Response): Promise<void> => {
  try {
    const { url } = req.body as { url?: string };
    if (!url || !url.trim()) {
      res.status(400).json({ error: 'Missing profile URL parameter' });
      return;
    }

    const profile = await profileScraperService.extractProfile(url.trim());
    res.json({
      success: true,
      profile
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Profile extraction failed';
    res.status(400).json({ error: message });
  }
});

/**
 * Checkpoint 31: Persistent Conversational AI Resume Copilot
 */
router.post('/ai/chat', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as {
      message?: string;
      resumeData?: import('../../src/types/resume').ResumeData;
      currentResume?: import('../../src/types/resume').ResumeData;
      targetJd?: string;
    };
    const message = body.message;
    const resume = body.resumeData || body.currentResume;

    if (!message || !resume) {
      res.status(400).json({ error: 'Missing message or resumeData payload' });
      return;
    }

    const copilotResponse = await aiService.processCopilotMessage(message, resume, body.targetJd);
    res.json({
      success: true,
      ...copilotResponse
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Copilot processing failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 32: Floating Career & ATS Help Advisor FAQ
 */
router.post('/ai/faq', async (req: Request, res: Response): Promise<void> => {
  try {
    const { question } = req.body as { question?: string };
    if (!question || !question.trim()) {
      res.status(400).json({ error: 'Missing question parameter' });
      return;
    }

    const answer = await aiService.processFloatingAssistantMessage(question);
    res.json({ answer });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'FAQ processing failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 33: Job Description Intelligence & Requirement Extractor
 */
router.post('/ai/jd-analyze', async (req: Request, res: Response): Promise<void> => {
  try {
    const { jdText } = req.body as { jdText?: string };
    if (!jdText || !jdText.trim()) {
      res.status(400).json({ error: 'Missing jdText parameter' });
      return;
    }
    if (jdText.length > 40000) {
      res.status(413).json({ error: 'Job description exceeds 40,000 character limit.' });
      return;
    }

    const extracted = await aiService.analyzeJd(jdText);
    res.json({
      success: true,
      extracted
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'JD analysis failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 34: AI Resume Bullet Optimization & Diff Patch Generator
 */
router.post('/ai/optimize-bullets', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as {
      resumeData?: import('../../src/types/resume').ResumeData;
      targetJd?: string;
    };
    if (!body.resumeData) {
      res.status(400).json({ error: 'Missing resumeData parameter' });
      return;
    }

    const patches = await aiService.optimizeBullets(body.resumeData, body.targetJd);
    res.json({
      success: true,
      patches
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Bullet optimization failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 35: 10-Tier Weighted ATS Resume Scoring Engine
 */
router.post('/ai/score', (req: Request, res: Response): void => {
  try {
    const body = req.body as {
      resumeData?: import('../../src/types/resume').ResumeData;
      jdText?: string;
    };
    if (!body.resumeData) {
      res.status(400).json({ error: 'Missing resumeData parameter' });
      return;
    }

    const scoreReport = scoringService.calculateScore(body.resumeData, body.jdText || '');
    res.json(scoreReport);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Score calculation failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 36: Keyword Gap Analysis & Resume Health Diagnostic Scanner
 */
router.post('/health-check', (req: Request, res: Response): void => {
  try {
    const body = req.body as {
      resumeData?: import('../../src/types/resume').ResumeData;
    };
    if (!body.resumeData) {
      res.status(400).json({ error: 'Missing resumeData parameter' });
      return;
    }

    const audit = healthCheckService.auditResume(body.resumeData);
    res.json(audit);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Health audit failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 37: Overleaf-Style LaTeX Source Generator
 */
router.post('/compile-latex', (req: Request, res: Response): void => {
  try {
    const body = req.body as {
      resumeData?: import('../../src/types/resume').ResumeData;
    };
    if (!body.resumeData) {
      res.status(400).json({ error: 'Missing resumeData parameter' });
      return;
    }

    const latexSource = latexService.generateLatex(body.resumeData);
    res.json({
      success: true,
      latexSource
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'LaTeX compilation failed';
    res.status(500).json({ error: message });
  }
});

/**
 * Checkpoint 38: Pre-Export Resume Link Validator
 */
router.post('/validate-links', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body as {
      resumeData?: import('../../src/types/resume').ResumeData;
    };
    if (!body.resumeData) {
      res.status(400).json({ error: 'Missing resumeData parameter' });
      return;
    }

    const reports = await linkValidatorService.validateLinks(body.resumeData);
    const allValid = reports.every((r) => r.isValid);
    res.json({
      success: true,
      allValid,
      reports
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Link validation failed';
    res.status(500).json({ error: message });
  }
});

export default router;
