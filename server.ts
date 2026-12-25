import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { SavedBrief } from './src/types/brief.ts';
import { buildBriefSections, computeReadiness } from './server/briefBuilder.ts';
import {
  analyzeProjectRequest,
  isAiAvailable,
  regenerateClarificationQuestions,
} from './server/geminiAnalyzer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_REQUEST_LENGTH = 20000;
const MIN_REQUEST_LENGTH = 12;

// Simple sliding-window rate limiter for AI analysis endpoints
const rateBucket = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

function aiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const clientIp = req.ip || req.socket.remoteAddress || 'local';
  const now = Date.now();
  const timestamps = (rateBucket.get(clientIp) || []).filter((t) => now - t < RATE_WINDOW_MS);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many analysis requests. Please wait a moment and try again.',
    });
    return;
  }

  timestamps.push(now);
  rateBucket.set(clientIp, timestamps);
  next();
}

// In-memory store for optional backend brief persistence
const savedBriefsStore = new Map<string, SavedBrief>();

function validateRequestText(rawText: unknown): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof rawText !== 'string') {
    return { ok: false, error: 'Please paste a valid project request text.' };
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Project request cannot be empty. Paste a client email, message, or brief to begin.' };
  }
  if (trimmed.length < MIN_REQUEST_LENGTH) {
    return {
      ok: false,
      error: `Request is too short (${trimmed.length} characters). Please include at least one full sentence describing what the client wants.`,
    };
  }
  if (trimmed.length > MAX_REQUEST_LENGTH) {
    return {
      ok: false,
      error: `Request exceeds the maximum limit of ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`,
    };
  }
  return { ok: true, text: rawText };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: isAiAvailable(),
      demoModeAvailable: true,
    });
  });

  app.post('/api/analyze', aiRateLimiter, async (req, res) => {
    const { requestText, projectTitle, mode } = req.body ?? {};
    const validation = validateRequestText(requestText);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const cleanTitle = typeof projectTitle === 'string' ? projectTitle.slice(0, 120).trim() : undefined;
    const analysisMode = mode === 'demo' ? 'demo' : 'auto';

    try {
      const analysis = await analyzeProjectRequest(validation.text, cleanTitle, analysisMode);
      res.json({ analysis });
    } catch (error) {
      console.error('Analysis endpoint error:', error);
      res.status(500).json({ error: 'Unable to analyze the request right now. Please try again.' });
    }
  });

  app.post('/api/reanalyze', aiRateLimiter, async (req, res) => {
    const { requestText, projectTitle, mode } = req.body ?? {};
    const validation = validateRequestText(requestText);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const cleanTitle = typeof projectTitle === 'string' ? projectTitle.slice(0, 120).trim() : undefined;
    const analysisMode = mode === 'demo' ? 'demo' : 'auto';

    try {
      const analysis = await analyzeProjectRequest(validation.text, cleanTitle, analysisMode);
      res.json({ analysis });
    } catch (error) {
      console.error('Reanalysis endpoint error:', error);
      res.status(500).json({ error: 'Unable to reanalyze the updated request.' });
    }
  });

  app.post('/api/generate-brief', (req, res) => {
    const { summary, confirmed, unclear, missing, vaguePhrases, scopeCreepAlerts, contradictions } =
      req.body ?? {};
    if (!Array.isArray(confirmed) || !Array.isArray(unclear) || !Array.isArray(missing)) {
      res.status(400).json({ error: 'Invalid analysis payload for brief generation.' });
      return;
    }

    const briefSections = buildBriefSections(
      typeof summary === 'string' ? summary : '',
      confirmed,
      unclear,
      missing,
      Array.isArray(scopeCreepAlerts) ? scopeCreepAlerts : [],
      Array.isArray(contradictions) ? contradictions : []
    );
    const readiness = computeReadiness(
      confirmed,
      unclear,
      missing,
      Array.isArray(vaguePhrases) ? vaguePhrases : [],
      Array.isArray(contradictions) ? contradictions : []
    );

    res.json({ briefSections, readiness });
  });

  app.post('/api/generate-questions', aiRateLimiter, async (req, res) => {
    const { originalText, confirmed, unclear, missing, mode } = req.body ?? {};
    const validation = validateRequestText(originalText);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const result = await regenerateClarificationQuestions(
        validation.text,
        Array.isArray(confirmed) ? confirmed : [],
        Array.isArray(unclear) ? unclear : [],
        Array.isArray(missing) ? missing : [],
        mode === 'demo' ? 'demo' : 'auto'
      );
      res.json(result);
    } catch (error) {
      console.error('Question regeneration error:', error);
      res.status(500).json({ error: 'Failed to regenerate clarification questions.' });
    }
  });

  app.get('/api/briefs', (_req, res) => {
    const list = Array.from(savedBriefsStore.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
    res.json({ briefs: list });
  });

  app.get('/api/briefs/:id', (req, res) => {
    const { id } = req.params;
    const brief = savedBriefsStore.get(id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found on server.' });
      return;
    }
    res.json({ brief });
  });

  app.post('/api/briefs', (req, res) => {
    const brief = req.body?.brief as SavedBrief | undefined;
    if (!brief || typeof brief.id !== 'string' || typeof brief.originalRequest !== 'string') {
      res.status(400).json({ error: 'Valid brief payload is required.' });
      return;
    }
    savedBriefsStore.set(brief.id, brief);
    res.status(201).json({ brief });
  });

  app.put('/api/briefs/:id', (req, res) => {
    const { id } = req.params;
    const brief = req.body?.brief as SavedBrief | undefined;
    if (!brief || typeof brief.originalRequest !== 'string') {
      res.status(400).json({ error: 'Valid brief payload is required.' });
      return;
    }
    savedBriefsStore.set(id, { ...brief, id });
    res.json({ brief: savedBriefsStore.get(id) });
  });

  app.put('/api/briefs/:id/approvals/:sectionId', (req, res) => {
    const { id, sectionId } = req.params;
    const brief = savedBriefsStore.get(id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found on server.' });
      return;
    }
    const { status, approvedBy, note } = req.body ?? {};
    if (status !== 'pending' && status !== 'approved' && status !== 'changes_requested') {
      res.status(400).json({ error: 'Invalid approval status.' });
      return;
    }
    const cleanAuthor =
      typeof approvedBy === 'string' ? approvedBy.trim().slice(0, 80) : '';
    const cleanNote =
      typeof note === 'string' ? note.trim().slice(0, 600) : undefined;

    const updated: SavedBrief = {
      ...brief,
      updatedAt: new Date().toISOString(),
      sectionApprovals: {
        ...(brief.sectionApprovals || {}),
        [sectionId]: {
          status,
          approvedBy: cleanAuthor || undefined,
          updatedAt: new Date().toISOString(),
          note: cleanNote || undefined,
        },
      },
    };
    savedBriefsStore.set(id, updated);
    res.json({ brief: updated });
  });

  app.post('/api/briefs/:id/comments', (req, res) => {
    const { id } = req.params;
    const brief = savedBriefsStore.get(id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found on server.' });
      return;
    }
    const { sectionId, author, role, text } = req.body ?? {};
    if (typeof sectionId !== 'string' || !sectionId.trim()) {
      res.status(400).json({ error: 'Valid sectionId is required.' });
      return;
    }
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Comment text cannot be empty.' });
      return;
    }
    const cleanAuthor =
      typeof author === 'string' && author.trim() ? author.trim().slice(0, 80) : 'Stakeholder';
    const cleanRole = role === 'Project Team' ? 'Project Team' : 'Stakeholder';
    const cleanText = text.trim().slice(0, 2000);

    const newComment = {
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sectionId: sectionId.trim().slice(0, 80),
      author: cleanAuthor,
      role: cleanRole as 'Stakeholder' | 'Project Team',
      text: cleanText,
      createdAt: new Date().toISOString(),
      resolved: false,
    };

    const updated: SavedBrief = {
      ...brief,
      updatedAt: new Date().toISOString(),
      comments: [...(brief.comments || []), newComment],
    };
    savedBriefsStore.set(id, updated);
    res.status(201).json({ comment: newComment, brief: updated });
  });

  app.patch('/api/briefs/:id/comments/:commentId', (req, res) => {
    const { id, commentId } = req.params;
    const brief = savedBriefsStore.get(id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found on server.' });
      return;
    }
    const existingComments = brief.comments || [];
    const target = existingComments.find((c) => c.id === commentId);
    if (!target) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    const nextResolved =
      typeof req.body?.resolved === 'boolean' ? req.body.resolved : !target.resolved;

    const updated: SavedBrief = {
      ...brief,
      updatedAt: new Date().toISOString(),
      comments: existingComments.map((c) =>
        c.id === commentId ? { ...c, resolved: nextResolved } : c
      ),
    };
    savedBriefsStore.set(id, updated);
    res.json({ brief: updated });
  });

  app.delete('/api/briefs/:id/comments/:commentId', (req, res) => {
    const { id, commentId } = req.params;
    const brief = savedBriefsStore.get(id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found on server.' });
      return;
    }
    const updated: SavedBrief = {
      ...brief,
      updatedAt: new Date().toISOString(),
      comments: (brief.comments || []).filter((c) => c.id !== commentId),
    };
    savedBriefsStore.set(id, updated);
    res.json({ brief: updated });
  });

  app.delete('/api/briefs/:id', (req, res) => {
    const { id } = req.params;
    savedBriefsStore.delete(id);
    res.json({ deleted: true, id });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
