import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '2mb' }));

const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
  '/firebase-blueprint.json',
  '/firestore.rules',
  '/DRAFT_firestore.rules',
  '/security_spec.md',
  '/eslint.config.js',
]);

app.use((req, res, next) => {
  const normalized = path.posix.normalize(req.path);
  if (BLOCKED_FILES.has(normalized) || normalized.startsWith('/node_modules/')) {
    return res.status(404).end();
  }
  return next();
});

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

app.get('/api/ai/status', (_req, res) => {
  res.json({ available: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/ai/quiz', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'NO_API_KEY',
      message: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const title = String(body.title || 'Quiz').slice(0, 160);
    const lang = ['vi', 'en', 'zh'].includes(body.lang) ? body.lang : 'vi';
    const rawCounts = body.counts && typeof body.counts === 'object' ? body.counts : {};
    const clamp = (v) => Math.max(0, Math.min(25, Math.floor(Number(v) || 0)));
    const counts = {
      mcq: clamp(rawCounts.mcq),
      tf: clamp(rawCounts.tf),
      short: clamp(rawCounts.short),
      essay: clamp(rawCounts.essay),
    };
    const total = counts.mcq + counts.tf + counts.short + counts.essay;
    if (total <= 0 || total > 50) {
      return res.status(400).json({
        error: 'INVALID_COUNTS',
        message: 'Total question count must be between 1 and 50.',
      });
    }

    const contextText = String(body.context || '').slice(0, 24000).trim();
    if (!contextText) {
      return res.status(400).json({
        error: 'EMPTY_CONTEXT',
        message: 'Mind map content is empty.',
      });
    }

    const langName = lang === 'vi' ? 'Vietnamese' : lang === 'zh' ? 'Simplified Chinese' : 'English';
    const prompt = [
      `You are an expert educator creating a study quiz in ${langName} based strictly on the provided mind map and notes.`,
      `Quiz Title: ${title}`,
      `Create EXACTLY these question counts:`,
      `- mcq (multiple choice, 4 distinct options, 1 correct index 0-3): ${counts.mcq}`,
      `- tf (true/false, answer is boolean true or false): ${counts.tf}`,
      `- short (short answer, answer is a concise key phrase/term): ${counts.short}`,
      `- essay (open-ended essay/discussion, answer is a concise model outline/rubric): ${counts.essay}`,
      ``,
      `Mind Map & Notes Content:`,
      contextText,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: `Generate accurate, clear, non-repetitive exam questions strictly grounded in the provided mind map content. Always write in ${langName}. Return valid JSON matching the schema.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['mcq', 'tf', 'short', 'essay'] },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answerIndex: { type: 'integer' },
                  answerBool: { type: 'boolean' },
                  answerText: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['type', 'question'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const raw = (interaction.output_text || '').trim();
    const parsed = JSON.parse(raw || '{"questions":[]}');
    const questions = Array.isArray(parsed.questions) ? parsed.questions.map((q) => {
      const type = ['mcq', 'tf', 'short', 'essay'].includes(q.type) ? q.type : 'short';
      const item = {
        type,
        question: String(q.question || '').trim(),
        explanation: String(q.explanation || '').trim(),
      };
      if (type === 'mcq') {
        const opts = Array.isArray(q.options) ? q.options.map((o) => String(o || '').trim()).filter(Boolean).slice(0, 6) : [];
        item.options = opts.length >= 2 ? opts : ['A', 'B', 'C', 'D'];
        item.answer = Math.max(0, Math.min(item.options.length - 1, Math.floor(Number(q.answerIndex) || 0)));
      } else if (type === 'tf') {
        item.answer = Boolean(q.answerBool);
      } else {
        item.answer = String(q.answerText || '').trim();
      }
      return item;
    }).filter((q) => q.question) : [];

    return res.json({ source: 'gemini', questions });
  } catch (err) {
    console.error('AI quiz generation error:', err);
    return res.status(502).json({
      error: 'AI_ERROR',
      message: err && err.message ? String(err.message) : 'Gemini request failed.',
    });
  }
});

app.post('/api/ai/voice-branches', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'NO_API_KEY',
      message: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const transcript = String(body.transcript || '').slice(0, 4000).trim();
    const lang = ['vi', 'en', 'zh'].includes(body.lang) ? body.lang : 'vi';
    const todayIso = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today || ''))
      ? String(body.today)
      : new Date().toISOString().slice(0, 10);
    const parentTitle = String(body.parentTitle || '').slice(0, 160).trim();

    if (!transcript) {
      return res.status(400).json({
        error: 'EMPTY_TRANSCRIPT',
        message: 'Transcript is empty.',
      });
    }

    const langName = lang === 'vi' ? 'Vietnamese' : lang === 'zh' ? 'Simplified Chinese' : 'English';
    const prompt = [
      `Today is ${todayIso}.`,
      parentTitle ? `Selected parent node: "${parentTitle}".` : '',
      `Language: ${langName}.`,
      `Extract crisp, actionable child mind-map branches from the spoken note below.`,
      `For each branch:`,
      `- text: concise branch title in ${langName} (max 10 words, no bullet prefix).`,
      `- dueDate: if a relative or explicit date is mentioned (e.g. Friday, tomorrow, next week, "thứ 6", "ngày mai", "15/01"), resolve it to YYYY-MM-DD relative to today (${todayIso}); otherwise empty string "".`,
      `- energy: classify brain effort as "high" (deep focus/hard thinking/building/writing), "med" (normal tasks/slides/meetings), or "low" (quick/easy/errands/cleanup).`,
      `- note: optional short extra detail if mentioned, else "".`,
      ``,
      `Spoken note:`,
      transcript,
    ].filter(Boolean).join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: `Convert rambling spoken thoughts into structured mind map branches with resolved YYYY-MM-DD deadlines and effort tags. Always write in ${langName}. Return valid JSON matching the schema.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            branches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  text: { type: 'string' },
                  dueDate: { type: 'string' },
                  energy: { type: 'string', enum: ['low', 'med', 'high'] },
                  note: { type: 'string' },
                },
                required: ['text', 'energy'],
              },
            },
          },
          required: ['branches'],
        },
      },
    });

    const raw = (interaction.output_text || '').trim();
    const parsed = JSON.parse(raw || '{"branches":[]}');
    const branches = Array.isArray(parsed.branches)
      ? parsed.branches
          .map((b) => ({
            text: String(b.text || '').trim().slice(0, 140),
            dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(b.dueDate || '').trim()) ? String(b.dueDate).trim() : '',
            energy: ['low', 'med', 'high'].includes(b.energy) ? b.energy : 'med',
            note: String(b.note || '').trim().slice(0, 240),
          }))
          .filter((b) => b.text)
          .slice(0, 16)
      : [];

    return res.json({ source: 'gemini', branches });
  } catch (err) {
    console.error('AI voice-branches error:', err);
    return res.status(502).json({
      error: 'AI_ERROR',
      message: err && err.message ? String(err.message) : 'Gemini request failed.',
    });
  }
});

app.use(express.static(__dirname, {
  extensions: ['html'],
  index: 'index.html',
  dotfiles: 'ignore',
}));

app.use((req, res, next) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`ClockMind server listening on http://${HOST}:${PORT}`);
});
