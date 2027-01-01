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

// ---- Zero-API-Key Fact-Check (Live Wikipedia Search + Sections Grounding) ----
const WIKI_SKIP_SECTIONS = /^(tham khảo|chú thích|xem thêm|liên kết ngoài|nguồn|thư mục|ghi chú|mục lục|references|see also|external links|notes|further reading|bibliography|sources|参考文献|参见|外部链接|注释|参考资料|延伸阅读)$/i;

const normSearch = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\u4e00-\u9fff\s.%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOP_WORDS = new Set([
  'la', 'cua', 'co', 'va', 'trong', 'cho', 'voi', 'mot', 'nhung', 'cac', 'nay', 'do', 'duoc', 'den',
  'tu', 'khi', 'o', 'tai', 'nhu', 've', 'theo', 'tren', 'duoi', 'sau', 'truoc', 'khong', 'hien',
  'nay', 'ngay', 'nam', 'khoang', 'hon', 'nhat', 'rat', 'se', 'da', 'dang', 'the', 'is', 'are',
  'was', 'were', 'of', 'in', 'to', 'for', 'and', 'or', 'a', 'an', 'on', 'at', 'by', 'with', 'from',
  'as', 'be', 'has', 'have', 'that', 'this', 'currently', 'about', 'around', 'over', 'more', 'than',
]);

function extractTokens(text) {
  return Array.from(
    new Set(
      normSearch(text)
        .split(' ')
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t))
    )
  );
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

function extractNumbersWithUnits(text) {
  let s = String(text || '');
  const unitPat = '(?:tỉnh|thành phố|triệu|tỷ|tỉ|nghìn|ngàn|quốc gia|nước|châu lục|hành tinh|countries|provinces|states|planets|continents)';
  WORD_NUM_MAP.forEach(([words, digit]) => {
    s = s.replace(new RegExp(`(^|[\\s,(])(?:${words})\\s+(?=${unitPat})`, 'gi'), `$1${digit} `);
  });
  const out = [];
  const re = /(\d+(?:[.,]\d+)?)\s*(tỉnh|thành phố|triệu|tỷ|tỉ|nghìn|ngàn|km²|km2|km|m|kg|g|năm|tháng|ngày|%|phần trăm|quốc gia|nước|người|châu lục|hành tinh|million|billion|thousand|percent|countries|provinces|states|planets|continents|people|years|亿|万|个|省|年|人)?/gi;
  let m;
  while ((m = re.exec(s)) !== null) {
    const rawNum = m[1].replace(',', '.');
    const val = Number(rawNum);
    if (!Number.isFinite(val)) continue;
    const unitRaw = normSearch(m[2] || '').replace('ti', 'ty').replace('ngan', 'nghin').replace('phan tram', '%').replace('km2', 'km');
    out.push({ raw: m[1], val, unit: unitRaw, full: m[0].trim() });
  }
  return out;
}

function splitSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?。！？])\s+/)
    .map((x) => x.replace(/\s+/g, ' ').trim())
    .filter((x) => x.length >= 18);
}

async function wikiJson(url, timeoutMs = 6500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'ClockMind/1.0 (local fact-check)' },
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (_e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyItemWithWikipedia(item, lang, todayIso) {
  const host = lang === 'en' ? 'en.wikipedia.org' : lang === 'zh' ? 'zh.wikipedia.org' : 'vi.wikipedia.org';
  const currentYear = Number(todayIso.slice(0, 4)) || 2027;
  const queryClean = String(item.text || '')
    .replace(/\b\d+(?:[.,]\d+)?\b/g, ' ')
    .replace(/[()[\]{}"'?!:;,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120) || item.text.slice(0, 120);

  const searchUrl = `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(queryClean)}&format=json&srlimit=3`;
  const searchData = await wikiJson(searchUrl);
  const hits = (searchData && searchData.query && Array.isArray(searchData.query.search))
    ? searchData.query.search
    : [];

  if (!hits.length) {
    const msg = lang === 'en'
      ? 'No directly matching Wikipedia article was found. Try phrasing with the main topic name.'
      : lang === 'zh'
        ? '未在维基百科找到直接匹配的词条，建议简化为核心主题词后重试。'
        : 'Chưa tìm thấy bài viết Wikipedia khớp trực tiếp. Bạn có thể ghi rõ tên chủ đề chính để đối chiếu tốt hơn.';
    return {
      id: item.id,
      status: item.previouslyVerifiedCorrect ? 'unchanged_correct' : 'correct',
      verdict: lang === 'en' ? 'Unverified topic' : lang === 'zh' ? '待补充来源' : 'Chưa có bài đối chiếu',
      explanation: msg,
      suggestedText: '',
      freshIdeas: [],
      evidence: '',
      pageTitle: '',
      pageUrl: '',
    };
  }

  const topTitle = hits[0].title;
  const detailUrl = `https://${host}/w/api.php?action=query&prop=extracts|info&exintro=1&explaintext=1&inprop=url&redirects=1&titles=${encodeURIComponent(topTitle)}&format=json`;
  const secUrl = `https://${host}/w/api.php?action=parse&page=${encodeURIComponent(topTitle)}&prop=sections&format=json`;
  const [detailData, secData] = await Promise.all([wikiJson(detailUrl), wikiJson(secUrl)]);

  const pages = detailData && detailData.query && detailData.query.pages ? Object.values(detailData.query.pages) : [];
  const page = pages[0] || {};
  const pageTitle = String(page.title || topTitle);
  const pageUrl = String(page.fullurl || `https://${host}/wiki/${encodeURIComponent(pageTitle.replace(/\s+/g, '_'))}`);
  const extract = String(page.extract || '').trim();
  const sentences = splitSentences(extract);

  // Harvest real sub-branch ideas from Wikipedia section titles + secondary hits
  const rawSections = secData && secData.parse && Array.isArray(secData.parse.sections)
    ? secData.parse.sections.map((s) => String(s.line || '').replace(/<[^>]*>/g, '').trim())
    : [];
  const sectionIdeas = rawSections
    .filter((s) => s.length >= 3 && s.length <= 48 && !WIKI_SKIP_SECTIONS.test(s))
    .slice(0, 4);
  const relatedHitIdeas = hits.slice(1).map((h) => String(h.title || '').trim()).filter((t) => t && t !== pageTitle);
  const freshPool = Array.from(new Set([...sectionIdeas, ...relatedHitIdeas])).slice(0, 3);

  // Score best matching sentence(s)
  const qTokens = extractTokens(item.text);
  const claimNums = extractNumbersWithUnits(item.text);
  let bestSent = sentences[0] || '';
  let bestScore = -1;
  for (const s of sentences) {
    const sn = normSearch(s);
    let score = 0;
    for (const tk of qTokens) if (sn.includes(tk)) score += 2;
    const sNums = extractNumbersWithUnits(s);
    for (const cn of claimNums) {
      if (cn.unit && sNums.some((x) => x.unit === cn.unit)) score += 5;
      if (sNums.some((x) => x.val === cn.val)) score += 2;
    }
    if (score > bestScore) { bestScore = score; bestSent = s; }
  }

  // Check for numeric / year conflicts against best sentence & full intro
  let status = 'correct';
  let suggestedText = '';
  let explanation = '';
  let verdict = '';

  let conflict = null;
  for (const cn of claimNums) {
    const isYear = cn.val >= 1500 && cn.val <= currentYear + 5 && cn.raw.length === 4;
    if (!cn.unit && !isYear) continue;
    const candidateSents = sentences.filter((s) => {
      const nums = extractNumbersWithUnits(s);
      return isYear
        ? nums.some((x) => x.raw.length === 4 && x.val >= 1500 && x.val <= currentYear + 5)
        : nums.some((x) => x.unit && x.unit === cn.unit);
    });
    if (!candidateSents.length) continue;
    const allMatches = candidateSents.flatMap((s) => extractNumbersWithUnits(s).filter((x) => (isYear ? (x.raw.length === 4 && x.val >= 1500 && x.val <= currentYear + 5) : x.unit === cn.unit)));
    const exactMatch = allMatches.some((x) => {
      if (isYear) return x.val === cn.val;
      return Math.abs(x.val - cn.val) <= Math.max(0.5, cn.val * 0.03);
    });
    if (!exactMatch && allMatches.length) {
      bestSent = candidateSents[0];
      conflict = { claim: cn, ref: allMatches[0], isYear };
      break;
    }
  }

  const mentionsCurrent = /(hiện nay|hiện tại|mới nhất|now|currently|latest|目前|现在)/i.test(item.text);
  const oldYear = claimNums.find((cn) => cn.val >= 1990 && cn.val <= currentYear - 4 && cn.raw.length === 4);

  if (conflict) {
    const outdatedHint = conflict.isYear || /(trước đây|từ năm|sáp nhập|cũ|hiện nay|formerly|previously|updated|since)/i.test(bestSent);
    status = outdatedHint ? 'outdated' : 'incorrect';
    const reClaim = new RegExp(`\\b${conflict.claim.raw.replace('.', '\\.')}\\b`);
    if (reClaim.test(item.text)) {
      suggestedText = item.text.replace(reClaim, conflict.ref.raw);
    }
    const shortEv = bestSent.length > 210 ? bestSent.slice(0, 207) + '…' : bestSent;
    verdict = status === 'outdated'
      ? (lang === 'en' ? 'May be outdated' : lang === 'zh' ? '可能已过时' : 'Có thể cần cập nhật')
      : (lang === 'en' ? 'Number mismatch' : lang === 'zh' ? '数据不一致' : 'Số liệu chưa khớp');
    explanation = lang === 'en'
      ? `Your note mentions “${conflict.claim.full}”, while Wikipedia (${pageTitle}) states “${conflict.ref.full}”: ${shortEv}`
      : lang === 'zh'
        ? `你的内容提到「${conflict.claim.full}」，而维基百科（${pageTitle}）记载为「${conflict.ref.full}」：${shortEv}`
        : `Nội dung của bạn ghi “${conflict.claim.full}”, nhưng Wikipedia (${pageTitle}) ghi “${conflict.ref.full}”: ${shortEv}`;
  } else if (mentionsCurrent && oldYear) {
    status = 'outdated';
    verdict = lang === 'en' ? 'Outdated year' : lang === 'zh' ? '年份偏旧' : 'Năm có thể đã cũ';
    const shortEv = bestSent.length > 200 ? bestSent.slice(0, 197) + '…' : bestSent;
    explanation = lang === 'en'
      ? `Your note says “current” with year ${oldYear.raw}. Latest context from Wikipedia (${pageTitle}): ${shortEv}`
      : lang === 'zh'
        ? `你的内容包含「目前」和年份 ${oldYear.raw}。维基百科（${pageTitle}）参考信息：${shortEv}`
        : `Ý này dùng từ hiện tại nhưng ghi năm ${oldYear.raw}. Thông tin tham chiếu mới nhất trên Wikipedia (${pageTitle}): ${shortEv}`;
  } else if (item.previouslyVerifiedCorrect) {
    status = 'unchanged_correct';
    verdict = lang === 'en' ? 'Still accurate' : lang === 'zh' ? '依然正确' : 'Đúng như cũ';
    const shortEv = bestSent.length > 180 ? bestSent.slice(0, 177) + '…' : bestSent;
    explanation = lang === 'en'
      ? `Still consistent with Wikipedia (${pageTitle})${shortEv ? `: ${shortEv}` : '.'} Here are fresh sub-branches you can expand:`
      : lang === 'zh'
        ? `依然与维基百科（${pageTitle}）一致${shortEv ? `：${shortEv}` : '。'} 以下是可补充的新方向：`
        : `Vẫn khớp với Wikipedia (${pageTitle})${shortEv ? `: ${shortEv}` : '.'} Bạn có thể bổ sung các nhánh mới từ bài viết:`;
  } else {
    status = 'correct';
    verdict = lang === 'en' ? 'Consistent' : lang === 'zh' ? '信息相符' : 'Khớp thông tin';
    const shortEv = bestSent.length > 200 ? bestSent.slice(0, 197) + '…' : bestSent;
    explanation = lang === 'en'
      ? `Matches Wikipedia (${pageTitle})${shortEv ? `: ${shortEv}` : '.'}`
      : lang === 'zh'
        ? `与维基百科（${pageTitle}）相符${shortEv ? `：${shortEv}` : '。'}`
        : `Khớp với Wikipedia (${pageTitle})${shortEv ? `: ${shortEv}` : '.'}`;
  }

  return {
    id: item.id,
    status,
    verdict,
    explanation,
    suggestedText,
    freshIdeas: status === 'unchanged_correct' ? freshPool : freshPool.slice(0, 2),
    evidence: bestSent.slice(0, 520),
    pageTitle,
    pageUrl,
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

    // Run polite bounded concurrency (3 at a time)
    const results = new Array(items.length);
    let cursor = 0;
    const workers = Array.from({ length: Math.min(3, items.length) }, async () => {
      while (cursor < items.length) {
        const i = cursor++;
        results[i] = await verifyItemWithWikipedia(items[i], lang, todayIso);
      }
    });
    await Promise.all(workers);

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
