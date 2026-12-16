import cors from 'cors';
import dotenv from 'dotenv';
import express, { type Express, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

interface IncomingMessageItem {
  fromName?: unknown;
  fromEmail?: unknown;
  date?: unknown;
  body?: unknown;
}

const PLACEHOLDER_KEYS = new Set([
  '',
  'your_gemini_key_here',
  'MY_GEMINI_API_KEY',
  'demo',
]);

export function getGeminiApiKey(): string | null {
  const raw = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!raw || PLACEHOLDER_KEYS.has(raw)) {
    return null;
  }
  return raw;
}

export function isAiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function buildLocalExtractiveSummary(
  subject: string,
  messages: Array<{ fromName: string; body: string }>
): string {
  if (messages.length === 0) {
    return subject ? `Тема: ${subject}` : 'Нет текста для анализа.';
  }
  const latest = messages[messages.length - 1];
  const mainOnly = latest.body
    .split('\n')
    .filter((line) => !line.trim().startsWith('>'))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = mainOnly
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  if (sentences.length >= 2) {
    return `${sentences[0]} ${sentences[1]}`.slice(0, 260);
  }
  if (sentences.length === 1) {
    return `${latest.fromName}: ${sentences[0]}`.slice(0, 260);
  }
  return `${latest.fromName} по теме «${subject}»: ${mainOnly.slice(0, 180)}`;
}

function buildLocalReplyDraft(
  subject: string,
  senderName: string,
  instruction: string
): string {
  const greeting = senderName ? `Здравствуйте, ${senderName.split(' ')[0]}!` : 'Здравствуйте!';
  const cleanInstruction = instruction.trim();
  if (cleanInstruction) {
    return `${greeting}\n\nСпасибо за письмо по теме «${subject}». ${cleanInstruction}\n\nБуду на связи, если потребуются уточнения.\n\nС уважением,`;
  }
  return `${greeting}\n\nСпасибо за письмо по теме «${subject}». Получил материалы, посмотрю детали и вернусь с обратной связью в ближайшее время.\n\nС уважением,`;
}

export function registerApiRoutes(app: Express): void {
  const allowedOrigins = new Set([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  app.use(
    '/api',
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use('/api', express.json({ limit: '200kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      isAiConfigured: isAiConfigured(),
    });
  });

  app.post('/api/ai/summarize', async (req: Request, res: Response) => {
    const body = req.body as { subject?: unknown; messages?: unknown } | undefined;
    const subject = sanitizeText(body?.subject, 300);
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];

    if (!subject && rawMessages.length === 0) {
      res.status(400).json({ error: 'Требуется тема или сообщения цепочки.' });
      return;
    }

    const messages = rawMessages.slice(-12).map((item) => {
      const m = (item && typeof item === 'object' ? item : {}) as IncomingMessageItem;
      return {
        fromName: sanitizeText(m.fromName, 120) || 'Отправитель',
        fromEmail: sanitizeText(m.fromEmail, 160),
        date: sanitizeText(m.date, 64),
        body: sanitizeText(m.body, 2500),
      };
    });

    const ai = createGeminiClient();
    if (!ai) {
      res.json({
        summary: buildLocalExtractiveSummary(subject, messages),
        source: 'extractive',
        isAiConfigured: false,
      });
      return;
    }

    try {
      const transcript = messages
        .map(
          (m, idx) =>
            `[${idx + 1}] От: ${m.fromName} <${m.fromEmail}> (${m.date})\n${m.body}`
        )
        .join('\n\n---\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Ты лаконичный ассистент для почтового клиента на русском языке. Составь краткое, деловое саммари переписки в 1–2 предложения (до 240 символов): суть решения и следующий шаг, без вводных слов, без списков и без markdown.',
        input: `Тема: ${subject}\n\nПереписка:\n${transcript}`,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const summary = (interaction.output_text ?? '').trim();
      if (!summary) {
        res.status(502).json({ error: 'Модель вернула пустой ответ.' });
        return;
      }

      res.json({
        summary,
        source: 'gemini',
        isAiConfigured: true,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Ошибка генерации ИИ-саммари';
      res.status(502).json({
        error: `Не удалось получить ответ ИИ: ${message}`,
        isAiConfigured: true,
      });
    }
  });

  app.post('/api/ai/draft', async (req: Request, res: Response) => {
    const body = req.body as
      | {
          subject?: unknown;
          senderName?: unknown;
          lastMessage?: unknown;
          instruction?: unknown;
        }
      | undefined;

    const subject = sanitizeText(body?.subject, 300);
    const senderName = sanitizeText(body?.senderName, 120);
    const lastMessage = sanitizeText(body?.lastMessage, 3000);
    const instruction = sanitizeText(body?.instruction, 500);

    if (!subject && !lastMessage && !instruction) {
      res.status(400).json({ error: 'Недостаточно контекста для черновика.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.json({
        draft: buildLocalReplyDraft(subject, senderName, instruction),
        source: 'extractive',
        isAiConfigured: false,
      });
      return;
    }

    try {
      const promptParts = [
        subject ? `Тема письма: ${subject}` : '',
        senderName ? `Собеседник: ${senderName}` : '',
        lastMessage ? `Последнее сообщение:\n${lastMessage}` : '',
        instruction ? `Пожелание пользователя: ${instruction}` : '',
      ].filter(Boolean);

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Ты помощник для написания деловых и вежливых писем на русском языке. Напиши готовый текст ответа (3–5 коротких предложений, без темы письма, без markdown и без кавычек).',
        input: promptParts.join('\n\n'),
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const draft = (interaction.output_text ?? '').trim();
      if (!draft) {
        res.status(502).json({ error: 'Модель вернула пустой черновик.' });
        return;
      }

      res.json({
        draft,
        source: 'gemini',
        isAiConfigured: true,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Ошибка генерации черновика';
      res.status(502).json({
        error: `Не удалось сформировать черновик: ${message}`,
        isAiConfigured: true,
      });
    }
  });
}

export function createStandaloneApiServer(): Express {
  const app = express();
  app.disable('x-powered-by');
  registerApiRoutes(app);
  return app;
}

const currentFile = fileURLToPath(import.meta.url);
const executedFile = process.argv[1] ? path.resolve(process.argv[1]) : '';

if (currentFile === executedFile) {
  const port = Number(process.env.PORT) || 8787;
  const host = '127.0.0.1';
  const app = createStandaloneApiServer();
  app.listen(port, host, () => {
    console.log(
      `[Pochta Zero API] Listening strictly on http://${host}:${port} (AI configured: ${isAiConfigured()})`
    );
  });
}
