// Records a narrated Kavach walkthrough -> demo/kavach-demo.mp4 (<10 MB).
// Setup (once, inside demo/):  npm i playwright && npx playwright install chromium
// Run:  node demo/make-demo.mjs [url]     Env: VOICE=Samantha RATE=175 CRF=28
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = process.argv[2] || 'https://kavach-162233544906.asia-south1.run.app/';
const VOICE = process.env.VOICE || 'Samantha';
const RATE = process.env.RATE || '175';
const CRF = process.env.CRF || '28';
const OUT = dirname(fileURLToPath(import.meta.url));
const VO = join(OUT, 'vo');
const SIZE = { width: 1280, height: 720 };
const GAP_MS = 400;

const NARRATION = {
  intro: 'Meet Kavach, an A.I. scam shield for every Indian, powered by Google Gemini.',
  type: 'Got a suspicious S.M.S. or WhatsApp message? Just paste it in. Kavach flags instant warning signs right away, even offline.',
  check: 'Tap Check now. Gemini analyses the message, along with any screenshots or call recordings you add.',
  verdict: 'In seconds, you get a clear verdict, with a confidence score and a simple summary you can even listen to.',
  xray: 'Scam X-ray highlights exactly which parts of the message are risky.',
  tactics: 'Kavach explains the psychological tricks being used on you, like urgency and fear.',
  steps: 'And it tells you exactly what to do next, with the 1930 cyber crime helpline one tap away.',
  report: 'If you lost money, Kavach drafts a ready-to-file complaint, pre-filled with details found in your proof.',
  lang: 'Everything works in Hindi, Marathi and English, so the whole family can use it.',
  quiz: 'A one-minute quiz helps people practise spotting scams before they happen.',
  urgent: 'Already paid, or shared an O.T.P.? The golden-hour guide shows urgent steps to stop the money. Kavach. Check before you act.',
};

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(VO, { recursive: true });
const clips = {};
for (const [id, text] of Object.entries(NARRATION)) {
  const file = join(VO, `${id}.aiff`);
  run('say', ['-v', VOICE, '-r', RATE, '-o', file, text]);
  const dur = parseFloat(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
  clips[id] = { file, ms: Math.ceil(dur * 1000) };
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: SIZE } });
const page = await context.newPage();
const t0 = Date.now();
const marks = [];

// Runs the actions while the clip plays; holds the scene until narration ends.
async function scene(id, actions = async () => {}) {
  const start = Date.now();
  marks.push({ id, at: start - t0 });
  await actions();
  const left = clips[id].ms + GAP_MS - (Date.now() - start);
  if (left > 0) await pause(left);
}

async function scrollTo(sel) {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), sel);
  await pause(900);
}

await page.goto(URL, { waitUntil: 'networkidle' });
await pause(800);

await scene('intro');
await scene('type', async () => {
  await page.locator('#text').click();
  await page.locator('#text').pressSequentially(
    'Dear customer, your SBI account will be BLOCKED today. Update KYC immediately: http://sbi-kyc-update.in/verify Share OTP to avoid suspension.',
    { delay: 25 },
  );
});
await scene('check', async () => {
  await page.locator('#submit').click();
  await page.locator('#result').waitFor({ state: 'visible', timeout: 60_000 });
});
await scene('verdict', () => scrollTo('#result'));
for (const [id, sel] of [['xray', '#xray-wrap'], ['tactics', '#tactics-wrap'], ['steps', '#steps']]) {
  if (await page.locator(sel).isVisible()) await scene(id, () => scrollTo(sel));
}
if (await page.locator('#report').isVisible()) {
  await scene('report', async () => {
    await scrollTo('#report');
    await page.locator('input[name="lost"][value="yes"]').check();
  });
}
await scene('lang', async () => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await pause(700);
  await page.locator('[data-lang="hi"]').click();
  await pause(clips.lang.ms / 3);
  await page.locator('[data-lang="mr"]').click();
  await pause(clips.lang.ms / 3);
  await page.locator('[data-lang="en"]').click();
});
await scene('quiz', async () => {
  await scrollTo('#quiz');
  await page.locator('#quiz [data-answer="SCAM"]').click();
});
await scene('urgent', async () => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await pause(700);
  await page.locator('#urgent summary').click();
});
await pause(800);

const raw = await page.video().path();
await context.close();
await browser.close();
const rawOut = join(OUT, 'kavach-raw.webm');
renameSync(raw, rawOut);

const inputs = marks.flatMap((m) => ['-i', clips[m.id].file]);
const delays = marks.map((m, i) => `[${i + 1}:a]adelay=${m.at}:all=1[a${i}]`).join(';');
const mix = `${marks.map((_, i) => `[a${i}]`).join('')}amix=inputs=${marks.length}:normalize=0[aout]`;
const final = join(OUT, 'kavach-demo.mp4');
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-i', rawOut, ...inputs,
  '-filter_complex', `${delays};${mix}`,
  '-map', '0:v', '-map', '[aout]',
  '-vf', 'fps=30,scale=1280:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '96k', '-ac', '1', '-shortest', '-movflags', '+faststart', final,
], { stdio: 'inherit' });

const mb = statSync(final).size / 1024 / 1024;
console.log(`Saved ${final} (${mb.toFixed(2)} MB)${mb > 10 ? ' – over 10 MB, rerun with CRF=31' : ''}`);
