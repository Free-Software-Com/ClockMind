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

function parseJsonLoose(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return {};
  try {
    return JSON.parse(txt);
  } catch (_e) {
    const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) return JSON.parse(fenced[1].trim());
    const start = txt.indexOf('{');
    const end = txt.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(txt.slice(start, end + 1));
    throw _e;
  }
}

function extractCitations(interaction) {
  const seen = new Set();
  const sources = [];
  const steps = Array.isArray(interaction && interaction.steps) ? interaction.steps : [];
  for (const step of steps) {
    if (!step || step.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const block of step.content) {
      if (!block || block.type !== 'text' || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations) {
        if (ann && ann.type === 'url_citation' && ann.url && !seen.has(ann.url)) {
          let safeUrl = '';
          try {
            const u = new URL(String(ann.url));
            if (u.protocol === 'https:' || u.protocol === 'http:') safeUrl = u.href;
          } catch (_e) {}
          if (!safeUrl) continue;
          seen.add(ann.url);
          sources.push({
            url: safeUrl,
            title: String(ann.title || '').trim() || safeUrl.replace(/^https?:\/\//, '').split('/')[0],
          });
        }
      }
    }
  }
  return sources.slice(0, 16);
}

app.post('/api/ai/fact-check', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'NO_API_KEY',
      message: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const lang = ['vi', 'en', 'zh'].includes(body.lang) ? body.lang : 'vi';
    const todayIso = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today || ''))
      ? String(body.today)
      : new Date().toISOString().slice(0, 10);
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((it, idx) => ({
        id: String(it && it.id != null ? it.id : `item-${idx}`).slice(0, 120),
        text: String((it && it.text) || '').replace(/\s+/g, ' ').trim().slice(0, 280),
        note: String((it && it.note) || '').replace(/\s+/g, ' ').trim().slice(0, 400),
        path: String((it && it.path) || '').replace(/\s+/g, ' ').trim().slice(0, 240),
        previouslyVerifiedCorrect: Boolean(it && it.previouslyVerifiedCorrect),
      }))
      .filter((it) => it.text)
      .slice(0, 15);

    if (!items.length) {
      return res.status(400).json({
        error: 'EMPTY_ITEMS',
        message: 'No items provided for fact-checking.',
      });
    }

    const langName = lang === 'vi' ? 'Vietnamese' : lang === 'zh' ? 'Simplified Chinese' : 'English';
    const schema = {
      type: 'object',
      properties: {
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              status: {
                type: 'string',
                enum: ['correct', 'incorrect', 'outdated', 'unchanged_correct'],
              },
              verdict: { type: 'string' },
              explanation: { type: 'string' },
              suggestedText: { type: 'string' },
              freshIdeas: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'status', 'verdict', 'explanation'],
          },
        },
      },
      required: ['results'],
    };

    const itemsText = items.map((it, i) => {
      const parts = [
        `${i + 1}. id="${it.id}"`,
        `text="${it.text}"`,
        it.note ? `note="${it.note}"` : '',
        it.path ? `path="${it.path}"` : '',
        `previouslyVerifiedCorrect=${it.previouslyVerifiedCorrect ? 'true' : 'false'}`,
      ].filter(Boolean);
      return parts.join(' | ');
    }).join('\n');

    const prompt = [
      `Today is ${todayIso}.`,
      `Write all human-readable fields strictly in ${langName}.`,
      `Fact-check each mind map item below using Google Search.`,
      `Rules for status:`,
      `- "incorrect": the claim/number/fact is factually wrong or misleading. Explain clearly in 1-2 sentences and provide a concise corrected replacement in suggestedText (short enough for a mind map node).`,
      `- "outdated": the info was once true or is incomplete/superseded as of ${todayIso}. Explain what changed and provide the updated node text in suggestedText.`,
      `- "unchanged_correct": use this when the item is factually accurate AND previouslyVerifiedCorrect=true. State clearly that it remains accurate just as before, keep suggestedText as "", and give 2-3 genuinely fresh, modern, concrete ideas/angles/updates in freshIdeas (short node titles in ${langName}).`,
      `- "correct": the item is factually accurate (or is a valid general topic/goal/heading with no error) and previouslyVerifiedCorrect=false. Confirm concisely, keep suggestedText as "", and optionally add 1-2 concise freshIdeas if helpful.`,
      `Always return one result per input item matching its exact id.`,
      `Return ONLY valid JSON matching: {"results":[{"id":"","status":"correct|incorrect|outdated|unchanged_correct","verdict":"","explanation":"","suggestedText":"","freshIdeas":[]}]}`,
      ``,
      `Items to check:`,
      itemsText,
    ].join('\n');

    const baseOpts = {
      model: 'gemini-helium',
      input: prompt,
      system_instruction: `You are a rigorous, grounded fact-checker and curriculum advisor. Always verify claims with Google Search when factual. Always respond in ${langName} as clean JSON.`,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    };

    let interaction;
    try {
      interaction = await ai.interactions.create({
        ...baseOpts,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });
    } catch (firstErr) {
      const msg = String((firstErr && firstErr.message) || '');
      if (/response_format|schema|mime_type|google_search|json/i.test(msg)) {
        interaction = await ai.interactions.create(baseOpts);
      } else {
        throw firstErr;
      }
    }

    const parsed = parseJsonLoose(interaction && interaction.output_text);
    const validStatuses = new Set(['correct', 'incorrect', 'outdated', 'unchanged_correct']);
    const inputById = new Map(items.map((it) => [it.id, it]));

    const results = Array.isArray(parsed.results)
      ? parsed.results
          .map((r) => {
            const id = String((r && r.id) || '').trim();
            const src = inputById.get(id);
            let status = validStatuses.has(r && r.status) ? r.status : 'correct';
            if (src && src.previouslyVerifiedCorrect && status === 'correct') {
              status = 'unchanged_correct';
            }
            const freshIdeas = Array.isArray(r && r.freshIdeas)
              ? r.freshIdeas.map((s) => String(s || '').trim().slice(0, 120)).filter(Boolean).slice(0, 4)
              : [];
            return {
              id,
              status,
              verdict: String((r && r.verdict) || '').trim().slice(0, 120),
              explanation: String((r && r.explanation) || '').trim().slice(0, 600),
              suggestedText: String((r && r.suggestedText) || '').trim().slice(0, 160),
              freshIdeas,
            };
          })
          .filter((r) => r.id && inputById.has(r.id))
      : [];

    const sources = extractCitations(interaction);
    return res.json({
      source: 'gemini',
      checkedAt: todayIso,
      results,
      sources,
    });
  } catch (err) {
    console.error('AI fact-check error:', err);
    return res.status(502).json({
      error: 'AI_ERROR',
      message: err && err.message ? String(err.message) : 'Gemini fact-check request failed.',
    });
  }
});

// ---- Zero-API-Key Fact-Check (Context-Aware Full Wikipedia + Strict Verification) ----
const WIKI_SKIP_SECTIONS = /^(tham khảo|chú thích|xem thêm|liên kết ngoài|nguồn|thư mục|ghi chú|mục lục|references|see also|external links|notes|further reading|bibliography|sources|参考文献|参见|外部链接|注释|参考资料|延伸阅读)$/i;

const normSearch = (s) =>
  String(s || '')
    .replace(/\u00a0/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\u4e00-\u9fff\s.%²]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP_WORDS = new Set([
  'la', 'cua', 'co', 'va', 'trong', 'cho', 'voi', 'mot', 'nhung', 'cac', 'nay', 'do', 'duoc', 'den',
  'tu', 'khi', 'o', 'tai', 'nhu', 've', 'theo', 'tren', 'duoi', 'sau', 'truoc', 'khong', 'hien',
  'ngay', 'nam', 'khoang', 'hon', 'nhat', 'rat', 'se', 'da', 'dang', 'xap', 'xi', 'tam', 'gan',
  'tong', 'so', 'chi', 'tiet', 'muc', 'phan', 'vi', 'tri', 'kich', 'thuoc', 'dac', 'diem', 'gioi',
  'thieu', 'quan', 'thong', 'tin', 'the', 'is', 'are', 'was', 'were', 'of', 'in', 'to', 'for',
  'and', 'or', 'a', 'an', 'on', 'at', 'by', 'with', 'from', 'as', 'be', 'has', 'have', 'that',
  'this', 'currently', 'about', 'around', 'over', 'more', 'than', 'approx', 'approximately',
  'size', 'location', 'overview', 'info', 'fact', 'facts', 'note',
]);

// Words that narrow a noun count (so "4 hành tinh đất đá" won't contradict "8 hành tinh",
// and "Vùng đồng bằng sông Cửu Long... 4 tỉnh" won't contradict "Việt Nam có 65 tỉnh")
const SUBTYPE_QUALIFIERS = [
  'dat da', 'khi', 'bang', 'lun', 'nho', 'lon', 'ben trong', 'ben ngoai', 'vong', 'noi', 'ngoai',
  'terrestrial', 'gas', 'ice', 'dwarf', 'inner', 'outer', 'giant', 'minor', 'major', 'sub',
  'trung binh', 'cuc', 'mean', 'polar',
];
const SUBREGION_WORDS = [
  'dong bang', 'vung ', 'mien ', 'khu vuc', 'tieu vung', 'phia bac', 'phia nam', 'phia dong', 'phia tay',
  'region', 'delta', 'peninsula', 'northern', 'southern', 'eastern', 'western', 'subset', 'sub-region',
];
const COUNT_UNITS = new Set(['tinh', 'tinh thanh', 'thanh pho', 'quoc gia', 'chau luc', 'hanh tinh']);

function extractTokens(text, opts = {}) {
  const dropGeneric = opts.dropGeneric !== false;
  return Array.from(
    new Set(
      normSearch(text)
        .split(' ')
        .filter((t) => t.length >= 2 && !(dropGeneric && STOP_WORDS.has(t)) && !/^\d+(?:[.,]\d+)?$/.test(t))
    )
  );
}

function stripLeadingLabel(text) {
  const s = String(text || '').replace(/\u00a0/g, ' ').trim();
  const idx = s.indexOf(':');
  if (idx > 0 && idx <= 40) {
    const after = s.slice(idx + 1).trim();
    if (after.length >= 4) return after;
  }
  return s;
}

const WORD_NUM_MAP = [
  ['mười hai|twelve', '12'],
  ['mười một|eleven', '11'],
  ['mười|ten', '10'],
  ['chín|nine', '9'],
  ['tám|eight', '8'],
  ['bảy|seven', '7'],
  ['sáu|six', '6'],
  ['năm|five', '5'],
  ['bốn|tư|four', '4'],
  ['ba|three', '3'],
  ['hai|two', '2'],
  ['một|one', '1'],
];

function parseLocalizedNumber(raw, lang) {
  const s = String(raw || '').trim();
  if (!s) return NaN;
  const hasDot = s.includes('.');
  const hasComma = s.includes(',');
  if (hasDot && hasComma) {
    // Whichever separator appears last is the decimal mark
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      return Number(s.replace(/\./g, '').replace(',', '.'));
    }
    return Number(s.replace(/,/g, ''));
  }
  if (hasDot) {
    // e.g. "6.378", "384.400", "1.234.567" -> thousands separator
    if (/^\d{1,3}(?:\.\d{3})+$/.test(s) && (lang === 'vi' || s.split('.').length > 2 || Number(s.replace(/\./g, '')) >= 1000)) {
      return Number(s.replace(/\./g, ''));
    }
    return Number(s);
  }
  if (hasComma) {
    // e.g. "6,378", "384,400", "1,234,567" -> thousands separator
    if (/^\d{1,3}(?:,\d{3})+$/.test(s) && (lang !== 'vi' || s.split(',').length > 2)) {
      return Number(s.replace(/,/g, ''));
    }
    // e.g. "6,38", "7,25" -> decimal comma
    return Number(s.replace(',', '.'));
  }
  return Number(s);
}

function normalizeUnit(rawUnit) {
  const u = String(rawUnit || '').replace(/\u00a0/g, ' ').toLowerCase().trim();
  if (!u) return '';
  if (/^(km²|km2|km vuông|km vuong|sq km|square km|square kilometers)$/.test(u)) return 'km2';
  if (/^(km|kilômét|kilomet|kilometers?|kilometres?)$/.test(u)) return 'km';
  if (/^(m²|m2|m vuông)$/.test(u)) return 'm2';
  if (/^(m|mét|met|meters?|metres?)$/.test(u)) return 'm';
  if (/^(dặm|dam|mi|miles?)$/.test(u)) return 'mi';
  if (/^(kg|kilôgam|kilogram|kilograms?)$/.test(u)) return 'kg';
  if (/^(tỷ|tỉ|ty|ti|billion|亿)$/.test(u)) return 'ty';
  if (/^(triệu|trieu|million)$/.test(u)) return 'trieu';
  if (/^(nghìn|ngàn|nghin|ngan|thousand|万)$/.test(u)) return 'nghin';
  if (/^(%|phần trăm|phan tram|percent)$/.test(u)) return '%';
  if (/^(tỉnh thành|tinh thanh|đơn vị hành chính cấp tỉnh|don vi hanh chinh cap tinh)$/.test(u)) return 'tinh thanh';
  if (/^(tỉnh|tinh|provinces?|states?|省)$/.test(u)) return 'tinh';
  if (/^(thành phố|thanh pho|cities)$/.test(u)) return 'thanh pho';
  if (/^(quốc gia|quoc gia|nước|nuoc|countries)$/.test(u)) return 'quoc gia';
  if (/^(châu lục|chau luc|continents)$/.test(u)) return 'chau luc';
  if (/^(hành tinh|hanh tinh|planets)$/.test(u)) return 'hanh tinh';
  if (/^(người|nguoi|people|dân|dan|人)$/.test(u)) return 'nguoi';
  if (/^(năm|nam|years?|年)$/.test(u)) return 'nam';
  if (/^(tháng|thang|months?)$/.test(u)) return 'thang';
  if (/^(ngày|ngay|days?)$/.test(u)) return 'ngay';
  if (/^(giờ|gio|hours?)$/.test(u)) return 'gio';
  if (/^(°c|độ c|do c|celsius)$/.test(u)) return 'c';
  return normSearch(u);
}

function extractNumbersWithUnits(text, lang = 'vi') {
  let s = String(text || '').replace(/\u00a0/g, ' ');
  const unitPat = '(?:tỉnh|thành phố|triệu|tỷ|tỉ|nghìn|ngàn|quốc gia|nước|châu lục|hành tinh|countries|provinces|states|planets|continents)';
  WORD_NUM_MAP.forEach(([words, digit]) => {
    s = s.replace(new RegExp(`(^|[\\s,(])(?:${words})\\s+(?=${unitPat})`, 'gi'), `$1${digit} `);
  });
  const out = [];
  const re = /(?<![\p{L}\d])(\d+(?:[.,]\d+)*)\s*(đơn vị hành chính cấp tỉnh|km²|km2|km vuông|km vuong|square kilometers|sq km|kilômét|kilomet|kilometers?|kilometres?|km|m²|m2|m vuông|mét|meters?|m|dặm|miles?|mi|kilograms?|kg|billion|tỷ|tỉ|million|triệu|thousand|nghìn|ngàn|phần trăm|percent|%|thành phố|tỉnh thành|tỉnh|provinces?|states?|quốc gia|nước|countries|châu lục|continents|hành tinh|planets|người|people|years?|năm|months?|tháng|days?|ngày|hours?|giờ|°c|độ c|亿|万|个|省|年|人)?(?![\p{L}])/giu;
  let m;
  while ((m = re.exec(s)) !== null) {
    const rawNum = m[1];
    const val = parseLocalizedNumber(rawNum, lang);
    if (!Number.isFinite(val)) continue;
    const unit = normalizeUnit(m[2] || '');
    out.push({
      raw: rawNum,
      val,
      unit,
      full: m[0].trim(),
      index: m.index,
      after: normSearch(s.slice(m.index + m[0].length, m.index + m[0].length + 28)),
    });
  }
  return out;
}

function splitSentences(text) {
  return String(text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/={2,}[^=]+={2,}/g, '\n')
    .split(/(?:(?<=[.!?。！？])\s+|\n+)/)
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter((x) => x.length >= 16);
}

const wikiCache = new Map();
const WIKI_CACHE_TTL_MS = 10 * 60 * 1000;

async function wikiJson(url, timeoutMs = 7000) {
  const cached = wikiCache.get(url);
  if (cached && cached.exp > Date.now()) return cached.data;

  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'ClockMind/1.0 (https://clockmind.app; local fact-check)' },
        signal: ctrl.signal,
      });
      if ((r.status === 429 || r.status === 503) && attempt === 0) {
        clearTimeout(timer);
        await new Promise((res) => setTimeout(res, 450));
        continue;
      }
      if (!r.ok) return null;
      const data = await r.json();
      if (wikiCache.size > 240) {
        const oldestKey = wikiCache.keys().next().value;
        wikiCache.delete(oldestKey);
      }
      wikiCache.set(url, { data, exp: Date.now() + WIKI_CACHE_TTL_MS });
      return data;
    } catch (_e) {
      if (attempt === 0) continue;
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

function extractContextTopics(itemPath) {
  if (!itemPath) return [];
  const parts = String(itemPath)
    .split(/\s*(?:→|->|>|\/)\s*/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 2 && s.length <= 60);
  if (!parts.length) return [];
  const out = [];
  // Prefer root topic first (e.g. "Trái Đất"), then nearest parent
  out.push(parts[0]);
  if (parts.length >= 2 && parts[parts.length - 1] !== parts[0]) {
    out.push(parts[parts.length - 1]);
  }
  return out;
}

function cleanQueryPhrase(str) {
  return String(str || '')
    .replace(/\u00a0/g, ' ')
    .replace(/~|≈|±/g, ' ')
    .replace(/\d+(?:[.,]\d+)*/g, ' ')
    // Use Unicode-safe boundaries so accented letters (e.g. "Mặt") don't split on ASCII \b
    .replace(/(?<![\p{L}\d])(km²|km2|km|mi|kg|cm|mm|m)(?![\p{L}\d])/giu, ' ')
    .replace(/[()[\]{}"'?!:;,.&/\\|+=-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
}

function hasExtraSubtypeQualifier(sentNorm, claimNorm, numInfo) {
  for (const q of SUBTYPE_QUALIFIERS) {
    if (claimNorm.includes(q)) continue;
    if (numInfo && numInfo.after && numInfo.after.startsWith(q)) return true;
  }
  if (numInfo && COUNT_UNITS.has(numInfo.unit)) {
    for (const r of SUBREGION_WORDS) {
      if (!claimNorm.includes(r) && sentNorm.includes(r)) return true;
    }
  }
  return false;
}

function scoreSentenceMatch(sent, qTokens, claimNorm, claimNums, lang) {
  const sn = normSearch(sent);
  let tokMatches = 0;
  for (const tk of qTokens) {
    if (sn.includes(tk)) tokMatches += 1;
  }
  const sNums = extractNumbersWithUnits(sent, lang);
  let score = tokMatches * 4;
  for (const cn of claimNums) {
    if (cn.unit && sNums.some((x) => x.unit === cn.unit)) score += 6;
    if (sNums.some((x) => Math.abs(x.val - cn.val) <= Math.max(0.5, cn.val * 0.03))) score += 10;
  }
  // Reward concise factual sentences over long rambling ones
  if (sent.length > 260) score -= 1;
  return { score, tokMatches, sNums, sn };
}

async function fetchWikiArticle(host, title) {
  const detailUrl = `https://${host}/w/api.php?action=query&prop=extracts|info&explaintext=1&inprop=url&redirects=1&titles=${encodeURIComponent(title)}&format=json`;
  const secUrl = `https://${host}/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=sections&format=json`;
  const [detailData, secData] = await Promise.all([wikiJson(detailUrl), wikiJson(secUrl)]);
  const pages = detailData && detailData.query && detailData.query.pages ? Object.values(detailData.query.pages) : [];
  const page = pages[0] || {};
  if (!page || page.missing != null) return null;
  const pageTitle = String(page.title || title);
  const pageUrl = String(page.fullurl || `https://${host}/wiki/${encodeURIComponent(pageTitle.replace(/\s+/g, '_'))}`);
  const extract = String(page.extract || '').slice(0, 26000).trim();
  const rawSections = secData && secData.parse && Array.isArray(secData.parse.sections)
    ? secData.parse.sections.map((s) => String(s.line || '').replace(/<[^>]*>/g, '').trim())
    : [];
  const sectionIdeas = rawSections
    .filter((s) => s.length >= 3 && s.length <= 48 && !WIKI_SKIP_SECTIONS.test(s))
    .slice(0, 4);
  return {
    title: pageTitle,
    url: pageUrl,
    extract,
    sentences: splitSentences(extract),
    sectionIdeas,
  };
}

async function verifyItemWithWikipedia(item, lang, todayIso) {
  const host = lang === 'en' ? 'en.wikipedia.org' : lang === 'zh' ? 'zh.wikipedia.org' : 'vi.wikipedia.org';
  const currentYear = Number(todayIso.slice(0, 4)) || 2027;

  const claimCore = stripLeadingLabel(item.text);
  const claimNorm = normSearch(claimCore);
  const claimTokens = extractTokens(claimCore, { dropGeneric: true });
  const claimNums = extractNumbersWithUnits(claimCore, lang);
  const contextTopics = extractContextTopics(item.path);
  const rootTopic = contextTopics[0] || '';
  const rootTokens = extractTokens(rootTopic, { dropGeneric: true });
  const coreQuery = cleanQueryPhrase(claimCore);

  // Build smart candidate queries combining mind-map context + claim
  const queries = [];
  if (rootTopic && coreQuery && !normSearch(coreQuery).includes(normSearch(rootTopic))) {
    queries.push(`${rootTopic} ${coreQuery}`.slice(0, 110));
  }
  if (coreQuery) queries.push(coreQuery);
  if (rootTopic && !queries.includes(rootTopic)) queries.push(rootTopic);

  // Query sequentially with early exit when first search already has strong hits (avoids Wikipedia 429)
  const hitMap = new Map();
  const collectHits = (resp) => {
    const arr = (resp && resp.query && Array.isArray(resp.query.search)) ? resp.query.search : [];
    for (let rank = 0; rank < arr.length; rank++) {
      const h = arr[rank];
      if (!h || !h.title) continue;
      const tNorm = normSearch(h.title);
      const snNorm = normSearch(String(h.snippet || '').replace(/<[^>]*>/g, ' '));
      const rootNorm = normSearch(rootTopic);
      let score = Math.max(0, 6 - rank);
      if (rootNorm && tNorm === rootNorm) score += 12;
      if (/^(danh sach|list of)\b/.test(tNorm) && !/(danh sach|list)/.test(claimNorm)) score -= 6;
      if (/\bthuoc tinh\b/.test(tNorm) && !/\bthuoc tinh\b/.test(claimNorm)) score -= 5;
      if (/\b(ngoai|outside|extrasolar|exoplanet)\b/.test(tNorm) && !/\b(ngoai|outside|extrasolar|exoplanet)\b/.test(claimNorm)) score -= 12;
      for (const tk of claimTokens) {
        if (tNorm.includes(tk)) score += 7;
        else if (snNorm.includes(tk)) score += 2.5;
      }
      for (const rk of rootTokens) {
        if (tNorm.includes(rk)) score += 6;
        else if (snNorm.includes(rk)) score += 2;
      }
      for (const cn of claimNums) {
        const snNums = extractNumbersWithUnits(String(h.snippet || '').replace(/<[^>]*>/g, ' '), lang);
        if (snNums.some((x) => Math.abs(x.val - cn.val) <= Math.max(0.5, cn.val * 0.03) && (!cn.unit || x.unit === cn.unit))) {
          score += 10;
        }
      }
      const prev = hitMap.get(h.title);
      if (!prev || score > prev.score) {
        hitMap.set(h.title, { title: h.title, score, snippet: String(h.snippet || '').replace(/<[^>]*>/g, ' ') });
      }
    }
  };

  for (let qi = 0; qi < Math.min(3, queries.length); qi++) {
    const resp = await wikiJson(`https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(queries[qi])}&format=json&srlimit=5`);
    collectHits(resp);
    const bestSoFar = Array.from(hitMap.values()).sort((a, b) => b.score - a.score)[0];
    if (bestSoFar && bestSoFar.score >= 16) break;
  }

  const rankedHits = Array.from(hitMap.values()).sort((a, b) => b.score - a.score);
  if (!rankedHits.length) {
    const msg = lang === 'en'
      ? 'No matching Wikipedia article was found. Try phrasing with the main topic name.'
      : lang === 'zh'
        ? '未在维基百科找到直接匹配的词条，建议简化为核心主题词后重试。'
        : 'Chưa tìm thấy bài viết Wikipedia khớp trực tiếp. Bạn có thể ghi rõ tên chủ đề chính để đối chiếu tốt hơn.';
    return {
      id: item.id,
      status: 'unverified',
      verdict: lang === 'en' ? 'Not enough sources' : lang === 'zh' ? '暂无来源' : 'Chưa đủ nguồn đối chiếu',
      explanation: msg,
      suggestedText: '',
      freshIdeas: [],
      evidence: '',
      pageTitle: '',
      pageUrl: '',
    };
  }

  // Fetch full plain-text content for top 2 best-ranked Wikipedia pages
  const candidateTitles = rankedHits.slice(0, 2).map((h) => h.title);
  const articles = (await Promise.all(candidateTitles.map((t) => fetchWikiArticle(host, t)))).filter(Boolean);
  if (!articles.length) {
    return {
      id: item.id,
      status: 'unverified',
      verdict: lang === 'en' ? 'Not enough sources' : lang === 'zh' ? '暂无来源' : 'Chưa đủ nguồn đối chiếu',
      explanation: lang === 'en' ? 'Could not load Wikipedia article text.' : lang === 'zh' ? '无法读取维基百科词条内容。' : 'Chưa tải được nội dung bài viết Wikipedia để đối chiếu.',
      suggestedText: '',
      freshIdeas: [],
      evidence: '',
      pageTitle: '',
      pageUrl: '',
    };
  }

  // Harvest sub-branch ideas from the primary matched article + related hits
  const primaryArt = articles[0];
  const relatedHitIdeas = rankedHits.slice(1, 4).map((h) => h.title).filter((t) => t && t !== primaryArt.title);
  const freshPool = Array.from(new Set([...primaryArt.sectionIdeas, ...relatedHitIdeas])).slice(0, 3);

  // Separate subject tokens (article title) vs attribute tokens specific to this claim
  const meaningfulClaimTokens = claimTokens.filter((tk) => tk.length >= 2);
  let bestArt = primaryArt;
  let bestSent = primaryArt.sentences[0] || '';
  let bestSentScore = -1;

  for (const art of articles) {
    for (const s of art.sentences) {
      const sc = scoreSentenceMatch(s, meaningfulClaimTokens, claimNorm, claimNums, lang);
      if (sc.score > bestSentScore) {
        bestSentScore = sc.score;
        bestSent = s;
        bestArt = art;
      }
    }
  }

  // Check quantitative claims strictly: confirm match first (pick best-scoring sentence), only flag mismatch with high attribute overlap!
  const meaningfulClaims = claimNums.filter((cn) => {
    const isYear = cn.val >= 1500 && cn.val <= currentYear + 5 && /^\d{4}$/.test(cn.raw);
    return Boolean(cn.unit) || isYear;
  });

  let status = 'unverified';
  let suggestedText = '';
  let explanation = '';
  let verdict = '';
  let confirmed = null;
  let conflict = null;
  let unverifiedNum = null;

  for (const cn of meaningfulClaims) {
    const isYear = cn.val >= 1500 && cn.val <= currentYear + 5 && /^\d{4}$/.test(cn.raw);
    const confirmCandidates = [];
    const conflictCandidates = [];

    for (const art of articles) {
      const artTitleNorm = normSearch(art.title);
      const artCoveredTokens = new Set(meaningfulClaimTokens.filter((tk) => artTitleNorm.includes(tk)));
      const minOverlapForConfirm = Math.max(1, Math.min(2, meaningfulClaimTokens.length));
      const minOverlapForConflict = meaningfulClaimTokens.length >= 2
        ? Math.max(2, Math.ceil(meaningfulClaimTokens.length * 0.6))
        : meaningfulClaimTokens.length;

      for (const s of art.sentences) {
        // Ignore list headers (e.g. "2 tỉnh có 5 thành phố trực thuộc:") and tiny fragments
        if (/[:;：；]\s*$/.test(s) || s.length < 24) continue;
        const sNums = extractNumbersWithUnits(s, lang).filter((x) =>
          isYear
            ? /^\d{4}$/.test(x.raw) && x.val >= 1500 && x.val <= currentYear + 5
            : x.unit && x.unit === cn.unit
        );
        if (!sNums.length) continue;

        const sn = normSearch(s);
        const sentTokensMatched = meaningfulClaimTokens.filter((tk) => sn.includes(tk));
        const combinedCount = new Set([...sentTokensMatched, ...artCoveredTokens]).size;
        const tol = isYear ? 0 : Math.max(0.5, cn.val * 0.03);
        const matchingNum = sNums.find((x) => Math.abs(x.val - cn.val) <= tol);

        if (matchingNum && combinedCount >= minOverlapForConfirm) {
          const exactDiff = Math.abs(matchingNum.val - cn.val);
          confirmCandidates.push({
            art,
            sent: s,
            claim: cn,
            ref: matchingNum,
            isYear,
            combinedCount,
            sentOverlap: sentTokensMatched.length,
            exactDiff,
          });
        } else if (!matchingNum && sentTokensMatched.length >= 1 && combinedCount >= minOverlapForConflict) {
          const isCount = COUNT_UNITS.has(cn.unit);
          // For total-count claims (e.g. "Việt Nam có 65 tỉnh"), ignore sentences talking about a sub-region or sub-category article
          if (isCount && SUBREGION_WORDS.some((r) => !claimNorm.includes(r) && sn.includes(r))) {
            continue;
          }
          if (isCount && /\bthuoc tinh\b/.test(artTitleNorm) && !/\bthuoc tinh\b/.test(claimNorm)) {
            continue;
          }
          if (/\b(ngoai|outside|extrasolar|exoplanet)\b/.test(artTitleNorm) && !/\b(ngoai|outside|extrasolar|exoplanet)\b/.test(claimNorm)) {
            continue;
          }
          const cleanRef = sNums.find((x) => !hasExtraSubtypeQualifier(sn, claimNorm, x));
          if (cleanRef) {
            const beforeNum = normSearch(s.slice(Math.max(0, cleanRef.index - 40), cleanRef.index));
            const isBareExistential = /^(?:co|co tong|there are|there is)$/.test(beforeNum);
            const hasTotalPhrase = /(?:^|\s)(?:co|gom|bao gom|tong cong|tong so|chia thanh|duoc chia thanh|has|have|consists? of|total(?:s|ing)?|divided into)(?:\s+(?:khoang|gan|tong|hon|tat ca|toan bo|about|around|roughly|approximately))?$/.test(beforeNum);
            const isTotalLike = hasTotalPhrase && !isBareExistential;
            conflictCandidates.push({
              art,
              sent: s,
              claim: cn,
              ref: cleanRef,
              isYear,
              isTotalLike,
              combinedCount,
              sentOverlap: sentTokensMatched.length,
              ratio: meaningfulClaimTokens.length ? combinedCount / meaningfulClaimTokens.length : 0,
            });
          }
        }
      }
    }

    if (confirmCandidates.length) {
      // Pick the closest exact number + highest attribute overlap + concise sentence
      confirmCandidates.sort((a, b) =>
        (b.sentOverlap - a.sentOverlap) ||
        (a.exactDiff - b.exactDiff) ||
        (b.combinedCount - a.combinedCount) ||
        (a.sent.length - b.sent.length)
      );
      confirmed = confirmCandidates[0];
      bestArt = confirmed.art;
      bestSent = confirmed.sent;
      continue;
    }
    if (conflictCandidates.length) {
      conflictCandidates.sort((a, b) =>
        (Number(b.isTotalLike) - Number(a.isTotalLike)) ||
        (b.combinedCount - a.combinedCount) ||
        (b.sentOverlap - a.sentOverlap) ||
        (a.sent.length - b.sent.length)
      );
      const top = conflictCandidates[0];
      const countGuardOk = !COUNT_UNITS.has(cn.unit) || top.isTotalLike;
      if (countGuardOk && (top.ratio >= 0.6 || (meaningfulClaimTokens.length <= 2 && top.sentOverlap >= 1))) {
        conflict = top;
        bestArt = top.art;
        bestSent = top.sent;
        break;
      }
    }
    unverifiedNum = cn;
  }

  const mentionsCurrent = /(hiện nay|hiện tại|mới nhất|now|currently|latest|目前|现在)/i.test(item.text);
  const oldYear = claimNums.find((cn) => cn.val >= 1990 && cn.val <= currentYear - 4 && /^\d{4}$/.test(cn.raw));
  const shortEv = bestSent.length > 220 ? bestSent.slice(0, 217) + '…' : bestSent;

  if (conflict) {
    const outdatedHint = conflict.isYear || /(trước đây|từ năm|sáp nhập|cũ|hiện nay|formerly|previously|updated|since)/i.test(bestSent);
    status = outdatedHint ? 'outdated' : 'incorrect';
    const escNum = conflict.claim.raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reClaim = new RegExp(`(?<!\\d)${escNum}(?!\\d)`);
    if (reClaim.test(item.text)) {
      suggestedText = item.text.replace(reClaim, conflict.ref.raw);
    }
    verdict = status === 'outdated'
      ? (lang === 'en' ? 'May be outdated' : lang === 'zh' ? '可能已过时' : 'Có thể cần cập nhật')
      : (lang === 'en' ? 'Number mismatch' : lang === 'zh' ? '数据不一致' : 'Số liệu chưa khớp');
    explanation = lang === 'en'
      ? `Your note mentions “${conflict.claim.full}”, while Wikipedia (${bestArt.title}) states “${conflict.ref.full}”: ${shortEv}`
      : lang === 'zh'
        ? `你的内容提到「${conflict.claim.full}」，而维基百科（${bestArt.title}）记载为「${conflict.ref.full}」：${shortEv}`
        : `Nội dung của bạn ghi “${conflict.claim.full}”, nhưng Wikipedia (${bestArt.title}) ghi “${conflict.ref.full}”: ${shortEv}`;
  } else if (confirmed && !(mentionsCurrent && oldYear)) {
    if (item.previouslyVerifiedCorrect) {
      status = 'unchanged_correct';
      verdict = lang === 'en' ? 'Still accurate' : lang === 'zh' ? '依然正确' : 'Đúng nhưng cũ';
      explanation = lang === 'en'
        ? `Still matches Wikipedia (${bestArt.title}): ${shortEv}`
        : lang === 'zh'
          ? `依然与维基百科（${bestArt.title}）一致：${shortEv}`
          : `Vẫn khớp với Wikipedia (${bestArt.title}): ${shortEv}`;
    } else {
      status = 'correct';
      verdict = lang === 'en' ? 'Accurate' : lang === 'zh' ? '信息相符' : 'Khớp thông tin';
      explanation = lang === 'en'
        ? `Confirmed by Wikipedia (${bestArt.title}): ${shortEv}`
        : lang === 'zh'
          ? `已由维基百科（${bestArt.title}）核实：${shortEv}`
          : `Khớp với Wikipedia (${bestArt.title}): ${shortEv}`;
    }
  } else if (mentionsCurrent && oldYear) {
    status = 'outdated';
    verdict = lang === 'en' ? 'Outdated year' : lang === 'zh' ? '年份偏旧' : 'Năm có thể đã cũ';
    explanation = lang === 'en'
      ? `Your note says “current” with year ${oldYear.raw}. Latest context from Wikipedia (${bestArt.title}): ${shortEv}`
      : lang === 'zh'
        ? `你的内容包含「目前」和年份 ${oldYear.raw}。维基百科（${bestArt.title}）参考信息：${shortEv}`
        : `Ý này dùng từ hiện tại nhưng ghi năm ${oldYear.raw}. Thông tin tham chiếu trên Wikipedia (${bestArt.title}): ${shortEv}`;
  } else if (unverifiedNum) {
    status = 'unverified';
    verdict = lang === 'en' ? 'Needs stronger source' : lang === 'zh' ? '未找到直接依据' : 'Chưa đủ dữ liệu đối chiếu';
    explanation = lang === 'en'
      ? `Wikipedia (${bestArt.title}) did not contain a directly matching sentence to confirm or contradict “${unverifiedNum.full}”. Try adding the main subject name or use Gemini AI (Search).`
      : lang === 'zh'
        ? `维基百科（${bestArt.title}）中未找到可直接证实或反驳「${unverifiedNum.full}」的对应句子。`
        : `Bài Wikipedia (${bestArt.title}) chưa có câu khớp trực tiếp để xác nhận hay bác bỏ “${unverifiedNum.full}” — nên tránh kết luận sai.`;
  } else if (bestSentScore >= 6) {
    status = item.previouslyVerifiedCorrect ? 'unchanged_correct' : 'correct';
    verdict = status === 'unchanged_correct'
      ? (lang === 'en' ? 'Still accurate' : lang === 'zh' ? '依然正确' : 'Đúng nhưng cũ')
      : (lang === 'en' ? 'Consistent' : lang === 'zh' ? '信息相符' : 'Khớp thông tin');
    explanation = lang === 'en'
      ? `${status === 'unchanged_correct' ? 'Still matches' : 'Matches'} Wikipedia (${bestArt.title}): ${shortEv}`
      : lang === 'zh'
        ? `${status === 'unchanged_correct' ? '依然与' : '与'}维基百科（${bestArt.title}）相符：${shortEv}`
        : `${status === 'unchanged_correct' ? 'Vẫn khớp với' : 'Khớp với'} Wikipedia (${bestArt.title}): ${shortEv}`;
  } else {
    status = 'unverified';
    verdict = lang === 'en' ? 'Not enough sources' : lang === 'zh' ? '暂无直接依据' : 'Chưa đủ dữ liệu đối chiếu';
    explanation = lang === 'en'
      ? `Found Wikipedia (${bestArt.title}), but no sentence closely matched this note.`
      : lang === 'zh'
        ? `找到维基百科（${bestArt.title}），但未找到与该内容高度匹配的句子。`
        : `Tìm thấy bài Wikipedia (${bestArt.title}), nhưng chưa có câu khớp sát ý này để kết luận.`;
  }

  return {
    id: item.id,
    status,
    verdict,
    explanation,
    suggestedText,
    freshIdeas: status === 'unchanged_correct' ? freshPool : freshPool.slice(0, 2),
    evidence: bestSent.slice(0, 520),
    pageTitle: bestArt.title,
    pageUrl: bestArt.url,
  };
}

app.post('/api/local/fact-check', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const lang = ['vi', 'en', 'zh'].includes(body.lang) ? body.lang : 'vi';
    const todayIso = /^\d{4}-\d{2}-\d{2}$/.test(String(body.today || ''))
      ? String(body.today)
      : new Date().toISOString().slice(0, 10);
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems
      .map((it, idx) => ({
        id: String(it && it.id != null ? it.id : `item-${idx}`).slice(0, 120),
        text: String((it && it.text) || '').replace(/\s+/g, ' ').trim().slice(0, 280),
        note: String((it && it.note) || '').replace(/\s+/g, ' ').trim().slice(0, 400),
        path: String((it && it.path) || '').replace(/\s+/g, ' ').trim().slice(0, 240),
        previouslyVerifiedCorrect: Boolean(it && it.previouslyVerifiedCorrect),
      }))
      .filter((it) => it.text)
      .slice(0, 10);

    if (!items.length) {
      return res.status(400).json({ error: 'EMPTY_ITEMS', message: 'No items provided.' });
    }

    // Run polite sequential lookup (1 at a time with TTL cache) so Wikipedia never 429s
    const results = [];
    for (const item of items) {
      results.push(await verifyItemWithWikipedia(item, lang, todayIso));
    }

    const seen = new Set();
    const sources = [];
    for (const r of results) {
      if (r && r.pageUrl && !seen.has(r.pageUrl)) {
        seen.add(r.pageUrl);
        sources.push({ url: r.pageUrl, title: `${r.pageTitle} (Wikipedia)` });
      }
    }

    return res.json({
      source: 'wikipedia',
      checkedAt: todayIso,
      results,
      sources,
    });
  } catch (err) {
    console.error('Local Wikipedia fact-check error:', err);
    return res.status(502).json({
      error: 'WIKI_ERROR',
      message: err && err.message ? String(err.message) : 'Wikipedia verification failed.',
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
