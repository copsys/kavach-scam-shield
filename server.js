import express from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEC } from './spec/kavach.spec.js';
import { quickScan, normalizeResult } from './spec/rules.js';
import { createAnalyzer, buildUserParts } from './lib/gemini.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8080;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash';
const { maxTextChars, maxFiles, maxUploadBytes } = SPEC.limits;
const ALLOWED_MIME = new Set(SPEC.allowedMime);

if (!process.env.GEMINI_API_KEY) {
  console.warn('WARNING: GEMINI_API_KEY is not set. /api/analyze will fail until it is provided.');
}
const analyze = createAnalyzer({ apiKey: process.env.GEMINI_API_KEY, model: MODEL, fallbackModel: FALLBACK_MODEL });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxUploadBytes, files: maxFiles },
  fileFilter: (_req, file, cb) => {
    // Browsers report m4a/webm recordings with codec suffixes, e.g. "audio/webm;codecs=opus"
    const base = file.mimetype.split(';')[0].trim().toLowerCase();
    if (ALLOWED_MIME.has(base)) return cb(null, true);
    cb(Object.assign(new Error('Unsupported file type. Upload an image (PNG/JPG/WEBP) or audio (MP3/WAV/M4A/OGG/WEBM).'), { status: 415, expose: true }));
  },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Cloud Run sits behind a single Google front end proxy

app.use((_req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=(self)',
  });
  next();
});

const staticOptions = {
  maxAge: '1h',
  setHeaders: (res, filePath) => {
    // Revalidate code (ETag) so HTML/JS/CSS and the service worker never go out of sync after a deploy
    if (/\.(html|js|css|webmanifest)$/.test(filePath)) res.set('Cache-Control', 'no-cache');
  },
};
app.use(express.static(path.join(__dirname, 'public'), staticOptions));
// The spec and rules are shared with the browser as ES modules
app.use('/spec', express.static(path.join(__dirname, 'spec'), staticOptions));

app.get('/healthz', (_req, res) => res.json({ ok: true, spec: SPEC.version }));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_PER_MIN || 10),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many checks. Please wait a minute and try again.' },
});

app.post('/api/analyze', limiter, upload.array('files', maxFiles), async (req, res, next) => {
  try {
    const lang = Object.hasOwn(SPEC.languages, req.body?.lang) ? req.body.lang : SPEC.defaultLanguage;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, maxTextChars) : '';
    const uploads = req.files || [];
    if (uploads.reduce((sum, f) => sum + f.size, 0) > maxUploadBytes) {
      return res.status(413).json({ error: 'Files are too large together (max 15 MB in total).' });
    }
    const files = uploads.map((f) => ({ mimeType: f.mimetype.split(';')[0].trim().toLowerCase(), data: f.buffer.toString('base64') }));

    if (!text && !files.length) {
      return res.status(400).json({ error: 'Please paste a message or upload a screenshot/recording.' });
    }

    const { hits: hints, trust } = quickScan(text);
    const raw = await analyze({ parts: buildUserParts({ text, files, hints, trust }), lang });
    res.json({ lang, ...normalizeResult(raw, text) });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 15 MB).'
      : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? `You can add up to ${maxFiles} files.` : 'Upload error.';
    return res.status(413).json({ error: msg });
  }
  console.error('[analyze]', err.message);
  if (err.expose) return res.status(err.status).json({ error: err.message });
  if (err.status === 429 || err.status === 503) return res.status(503).json({ error: 'Kavach is busy right now. Please try again in a minute.' });
  // Do not leak upstream/internal error details to the client
  res.status(500).json({ error: 'Something went wrong while checking. Please try again.' });
});

app.listen(PORT, () => console.log(`Kavach listening on http://localhost:${PORT} (model: ${MODEL}, spec ${SPEC.version})`));
