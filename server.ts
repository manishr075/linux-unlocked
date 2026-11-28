import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  AiAnalyzeMigrationRequest,
  AiChatRequest,
  AiExplainRequest,
  MentorMode,
  MigrationAuditPlanPayload,
} from './src/types/api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function resolveDistDir(currentDir = __dirname): string {
  return path.basename(currentDir) === 'dist' ? currentDir : path.resolve(currentDir, 'dist');
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message:
        'The Gemini API key appears invalid or lacks permission. Please verify your key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Please wait a moment or check your billing tier in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: `Gemini request failed: ${raw.slice(0, 240)}`,
  };
}

const VALID_MODES = new Set<MentorMode>(['fast', 'standard', 'thinking']);

function normalizeMode(raw: unknown): MentorMode {
  return typeof raw === 'string' && VALID_MODES.has(raw as MentorMode)
    ? (raw as MentorMode)
    : 'standard';
}

export function formatMigrationPlanSummary(body: AiAnalyzeMigrationRequest): string | null {
  if (typeof body.planSummary === 'string' && body.planSummary.trim().length > 0) {
    return body.planSummary.trim().slice(0, 3500);
  }
  const p = body.plan as Partial<MigrationAuditPlanPayload> | undefined;
  if (!p || typeof p !== 'object') {
    return null;
  }
  const parts = [
    p.currentOs ? `Current OS: ${String(p.currentOs)}` : null,
    p.primaryWorkflow ? `Workflow: ${String(p.primaryWorkflow)}` : null,
    p.hardwareFormFactor || p.gpuVendor || p.wifiChipset
      ? `Hardware: ${String(p.hardwareFormFactor ?? 'Unknown')} | GPU: ${String(p.gpuVendor ?? 'Unknown')} | Wi-Fi: ${String(p.wifiChipset ?? 'Unknown')}`
      : null,
    p.targetDistro ? `Target Distro: ${String(p.targetDistro)}` : null,
    p.installMethod ? `Install Method: ${String(p.installMethod)}` : null,
    Array.isArray(p.selectedSoftware) && p.selectedSoftware.length > 0
      ? `Software Profile: ${p.selectedSoftware.map((s) => String(s)).join('; ')}`
      : null,
    p.backupsCompleted ? `Backups Completed: ${String(p.backupsCompleted)}` : null,
    p.readinessCompleted ? `Readiness Completed: ${String(p.readinessCompleted)}` : null,
  ].filter(Boolean);

  if (parts.length === 0) return null;
  return parts.join('\n').slice(0, 3500);
}

// Sliding-window rate limiter for AI routes (30 req/min per IP)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const recent = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many AI requests from this session. Please pause a few seconds before trying again.',
    });
    return;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 1000) {
    for (const [ip, hits] of rateBuckets.entries()) {
      if (hits.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        rateBuckets.delete(ip);
      }
    }
  }
  next();
}

function initSse(res: Response) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
}

function writeSseEvent(res: Response, payload: Record<string, unknown>) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

const LINUX_MENTOR_SYSTEM_PROMPT = `You are the Linux Unlocked Systems Mentor — a calm, accurate, and unbiased Linux & operating systems educator.
Your mission is to help beginners, Windows/macOS switchers, CS students, and developers understand Linux clearly and safely.
Guidelines:
- Be technically accurate and grounded in real Linux concepts (POSIX, kernel space vs user space, systemd, Wayland/X11, Flatpak, native package managers, MBR/GPT, UEFI, filesystems).
- Stay strictly honest about trade-offs: acknowledge where Linux excels and where limitations exist (Adobe Creative Cloud, kernel-level anti-cheat multiplayer games, proprietary vendor peripherals).
- Never advise destructive disk or root commands without clear backup warnings.
- Keep responses concise, structured with clear Markdown headings or short bullet points, and directly actionable.
- When explaining terminal commands, break down the command name, flags, and arguments cleanly.`;

export function createApiApp(clientOverride?: GoogleGenAI | null) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });
  app.use(express.json({ limit: '128kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY.trim() !== '' &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      ),
    });
  });

  // Multi-turn Gemini Mentor Chat (supports streaming SSE + Fast / Balanced / Deep Thinking modes)
  app.post('/api/ai/chat', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = clientOverride !== undefined ? clientOverride : getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable the Linux Mentor.',
      });
      return;
    }

    const body = req.body as Partial<AiChatRequest>;
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'A non-empty messages array is required.' });
      return;
    }

    const sanitizedMessages = body.messages
      .slice(-16)
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0,
      )
      .map((m) => ({
        role: m.role as 'user' | 'model',
        parts: [{ text: m.text.slice(0, 4000) }],
      }));

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'No valid message content provided.' });
      return;
    }

    const mode = normalizeMode(body.mode);
    const contextNote =
      typeof body.context === 'string' && body.context.trim().length > 0
        ? `\nCurrent user page context: ${body.context.slice(0, 500)}`
        : '';

    const systemInstruction = `${LINUX_MENTOR_SYSTEM_PROMPT}${contextNote}`;
    const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
    const history = sanitizedMessages.slice(0, -1);

    let model: string;
    let config: Record<string, unknown>;

    if (mode === 'fast') {
      model = 'gemini-3.1-flash-lite';
      config = {
        systemInstruction: `${systemInstruction}\nBe brief and direct (under 150 words) for fast reading.`,
      };
    } else if (mode === 'thinking') {
      model = 'gemini-4-hydrogen';
      config = {
        systemInstruction: `${systemInstruction}\nThink deeply through architecture, kernel/user-space boundaries, hardware compatibility, and safe migration edge cases before answering.`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      };
    } else {
      model = 'gemini-4-hydrogen';
      config = {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      };
    }

    const wantsStream = Boolean(body.stream);
    let clientAborted = false;
    req.on('close', () => {
      clientAborted = true;
    });

    try {
      const chat = ai.chats.create({ model, history, config });

      if (wantsStream) {
        initSse(res);
        const stream = await chat.sendMessageStream({
          message: lastMessage.parts[0].text,
        });
        for await (const chunk of stream) {
          if (clientAborted) break;
          const delta = chunk.text ?? '';
          if (delta) {
            writeSseEvent(res, { delta, model, mode });
          }
        }
        if (!clientAborted) {
          writeSseEvent(res, { done: true, model, mode });
          res.end();
        }
        return;
      }

      const response = await chat.sendMessage({
        message: lastMessage.parts[0].text,
      });

      res.json({
        text: response.text ?? '',
        model,
        mode,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      if (wantsStream && res.headersSent) {
        writeSseEvent(res, { error: formatted.message });
        res.end();
      } else {
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  });

  // Low-latency explainer using gemini-3.1-flash-lite
  app.post('/api/ai/explain', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = clientOverride !== undefined ? clientOverride : getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable instant explanations.',
      });
      return;
    }

    const body = req.body as Partial<AiExplainRequest>;
    if (typeof body.topic !== 'string' || body.topic.trim().length === 0) {
      res.status(400).json({ error: 'A topic or command string is required.' });
      return;
    }

    const topic = body.topic.trim().slice(0, 600);
    const depth =
      body.depth === 'beginner' || body.depth === 'technical'
        ? body.depth
        : 'practical';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Explain this Linux topic or shell command at a "${depth}" depth level in 3-5 concise sentences with one practical example:\n\n${topic}`,
        config: {
          systemInstruction: LINUX_MENTOR_SYSTEM_PROMPT,
        },
      });

      res.json({
        text: response.text ?? '',
        model: 'gemini-3.1-flash-lite',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Deep Thinking Migration Plan Audit (accepts either planSummary string or structured plan payload, supports SSE)
  app.post('/api/ai/analyze-migration', aiRateLimiter, async (req: Request, res: Response) => {
    const ai = clientOverride !== undefined ? clientOverride : getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run Deep Migration Analysis.',
      });
      return;
    }

    const body = req.body as AiAnalyzeMigrationRequest;
    const planSummary = formatMigrationPlanSummary(body);
    if (!planSummary) {
      res.status(400).json({ error: 'A migration plan summary or structured plan object is required.' });
      return;
    }

    const wantsStream = Boolean(body.stream);
    let clientAborted = false;
    req.on('close', () => {
      clientAborted = true;
    });

    const prompt = `Audit this user's Linux migration plan. Identify the top 3 concrete risks (hardware drivers, firmware, BitLocker/Secure Boot, software blockers), recommend the safest next step, and provide a tailored Live USB verification checklist.\n\nMigration Plan:\n${planSummary}`;
    const config = {
      systemInstruction: LINUX_MENTOR_SYSTEM_PROMPT,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    };

    try {
      if (wantsStream) {
        initSse(res);
        const stream = await ai.models.generateContentStream({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config,
        });
        for await (const chunk of stream) {
          if (clientAborted) break;
          const delta = chunk.text ?? '';
          if (delta) {
            writeSseEvent(res, { delta, model: 'gemini-4-hydrogen', thinkingLevel: 'HIGH' });
          }
        }
        if (!clientAborted) {
          writeSseEvent(res, { done: true, model: 'gemini-4-hydrogen', thinkingLevel: 'HIGH' });
          res.end();
        }
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config,
      });

      res.json({
        text: response.text ?? '',
        model: 'gemini-4-hydrogen',
        thinkingLevel: 'HIGH',
      });
    } catch (err) {
      const formatted = formatApiError(err);
      if (wantsStream && res.headersSent) {
        writeSseEvent(res, { error: formatted.message });
        res.end();
      } else {
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = resolveDistDir();
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );
    app.use(
      express.static(distDir, {
        index: false,
      }),
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Linux Unlocked server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

const isEntrypoint =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
