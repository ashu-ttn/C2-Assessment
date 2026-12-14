import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { PORT, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from './src/config/index.js';
import { createAuthMiddleware } from './src/middleware/auth.js';
import { authService } from './src/services/authService.js';
import { auditLogger } from './src/services/auditService.js';
import { askQuestion } from './src/agent/graph.js';
import { handleMcpHttp } from './src/mcp/http.js';

const AskRequestSchema = z.object({
  question: z.string().trim().min(1, 'Question is required').max(1000, 'Question too long'),
});

export function createApp({
  auth = authService,
  audit = auditLogger,
  askFn = askQuestion,
  mcpHandler = handleMcpHttp,
} = {}) {
  const app = express();
  const requireApiKey = createAuthMiddleware({ auth, audit, iface: 'rest' });
  const requireMcpKey = createAuthMiddleware({ auth, audit, iface: 'mcp_http' });

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '64kb' }));

  const limiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
  });
  app.use('/ask', limiter);
  app.use('/mcp', limiter);

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.post('/ask', requireApiKey, async (req, res, next) => {
    const parsed = AskRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      await audit.log({
        requestId: req.requestId,
        iface: 'rest',
        endpointOrTool: 'POST /ask',
        keyId: req.auth.keyId,
        team: req.auth.team,
        outcome: 'error',
        statusCode: 400,
        durationMs: performance.now() - req.startTime,
        meta: { reason: 'validation_error' },
      });
      return res.status(400).json({ error: 'Invalid request body' });
    }

    try {
      const result = await askFn({
        question: parsed.data.question,
        team: req.auth.team,
        allowedTeams: req.auth.allowedTeams,
      });

      await audit.log({
        requestId: req.requestId,
        iface: 'rest',
        endpointOrTool: 'POST /ask',
        keyId: req.auth.keyId,
        team: req.auth.team,
        outcome: result.status === 'answered' ? 'success' : 'not_found',
        statusCode: 200,
        durationMs: performance.now() - req.startTime,
        meta: {
          citation_count: result.citations.length,
          rewrite_count: result.rewrite_count ?? 0,
        },
      });

      return res.status(200).json({
        answer: result.answer,
        citations: result.citations,
        status: result.status,
      });
    } catch (err) {
      return next(err);
    }
  });

  app.all('/mcp', requireMcpKey, async (req, res, next) => {
    try {
      await mcpHandler(req, res);
    } catch (err) {
      next(err);
    }
  });

  app.use(async (err, req, res, _next) => {
    await audit.log({
      requestId: req.requestId,
      iface: 'rest',
      endpointOrTool: `${req.method} ${req.path}`,
      keyId: req.auth?.keyId || 'anonymous',
      team: req.auth?.team || 'unauthenticated',
      outcome: 'error',
      statusCode: 500,
      durationMs: req.startTime ? performance.now() - req.startTime : 0,
    });
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp();
  app.listen(PORT, () => {
    process.stdout.write(
      JSON.stringify({ level: 'info', msg: 'server_started', port: PORT }) + '\n'
    );
  });
}
