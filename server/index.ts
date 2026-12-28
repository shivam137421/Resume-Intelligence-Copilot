import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import apiRouter from './routes/api';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security headers & CORS
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// API Routes
app.use('/api', apiRouter);

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Unknown API route fallback
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND' });
});

// Global defensive error handler (handles malformed JSON, Multer size limits & unexpected failures)
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({
      error: err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the 15MB size limit.' : err.message,
      code: 'UPLOAD_ERROR'
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'Malformed JSON request body.',
      code: 'INVALID_JSON'
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error('Unhandled server error:', message);
  res.status(500).json({
    error: 'Internal server error while processing request.',
    code: 'INTERNAL_ERROR'
  });
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(` AI Resume Workspace Server running on port ${PORT}`);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(` Gemini AI Key Configured: ${Boolean(process.env.GEMINI_API_KEY)}`);
  console.log(`====================================================`);
});
