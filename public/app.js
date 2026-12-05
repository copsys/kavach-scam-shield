import { SPEC } from '/spec/kavach.spec.js';
import { quickScan, offlineResult, highlightRanges, reportPlan, buildComplaint } from '/spec/rules.js';
import { I18N } from './i18n.js';

const $ = (sel) => document.querySelector(sel);
const state = {
  lang: SPEC.defaultLanguage, files: [],
  recorder: null, result: null, checkedText: '', readAloud: '', quiz: { i: 0, right: 0, total: 0 },
};

// ---------- Language ----------
const t = (key, vars = {}) => (I18N[state.lang]?.[key] ?? I18N.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const pick = (obj) => obj?.[state.lang] ?? obj?.en ?? '';

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function applyLang(lang) {
  state.lang = Object.hasOwn(SPEC.languages, lang) ? lang : SPEC.defaultLanguage;
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((n) => { n.placeholder = t(n.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-aria]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === state.lang)));
  renderExamples();
  renderQuickSigns();
  renderEvidence();
  renderPlatformOptions();
  if (state.result && !$('#report').hidden) {
    renderIncidentIds(state.result.incident);
    renderChannels();
  }
  renderQuiz(state.quiz.answered ?? null);
  try { localStorage.setItem('kavach-lang', state.lang); } catch { /* private mode */ }
}

document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.lang === state.lang) return;
  applyLang(b.dataset.lang);
  const r = state.result;
  if (!r) return;
  // Re-explain the current result in the newly chosen language (e.g. for a parent who reads Marathi)
  if (r.offline) renderResult(offlineResult(state.checkedText, state.lang));
  else if (r.lang !== state.lang && !$('#submit').disabled) $('#form').requestSubmit();
}));

// ---------- Text size ----------
function setLargeText(on) {
  document.documentElement.classList.toggle('large-text', on);
  $('#text-size').setAttribute('aria-pressed', String(on));
  try { localStorage.setItem('kavach-large', on ? '1' : ''); } catch { /* private mode */ }
}
$('#text-size').addEventListener('click', () => setLargeText(!document.documentElement.classList.contains('large-text')));


// ---------- Text input: examples, paste, instant signs ----------
function setText(value) {
  $('#text').value = value.slice(0, SPEC.limits.maxTextChars);
  renderQuickSigns();
}

function renderExamples() {
  $('#examples-list').replaceChildren(...SPEC.examples.map((ex) => {
    const chip = el('button', pick(ex.label), 'chip');
    chip.type = 'button';
    chip.addEventListener('click', () => { setText(ex.text); $('#text').focus(); });
    return chip;
  }));
}

function renderQuickSigns() {
  const { hits } = quickScan($('#text').value);
  const seen = new Set();
  const chips = hits.filter((h) => !seen.has(h.category) && seen.add(h.category)).map((h) => {
    // The generic OTHER category reads better as its trick name, e.g. "Secrecy"
    const c = h.category === SPEC.fallbackCategory && h.tactic ? SPEC.tactics[h.tactic] : SPEC.redFlagCategories[h.category];
    return el('span', `${c.icon} ${pick(c.label)}`, 'sign');
  });
  $('#quick-signs-list').replaceChildren(...chips);
  $('#quick-signs').hidden = chips.length === 0;
}

let scanTimer;
$('#text').addEventListener('input', () => { clearTimeout(scanTimer); scanTimer = setTimeout(renderQuickSigns, 150); });
$('#text').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#form').requestSubmit();
});

if (navigator.clipboard?.readText) {
  $('#paste').hidden = false;
  $('#paste').addEventListener('click', async () => {
    $('#error').hidden = true;
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) throw new Error('empty');
      setText(text);
      $('#submit').focus();
    } catch {
      showError(t('pasteFail'));
      $('#text').focus();
    }
  });
}

// ---------- Evidence: any mix of screenshots and recordings ----------
const isAllowed = (f) => SPEC.allowedMime.includes((f.type || '').split(';')[0].toLowerCase()) || /^audio\//.test(f.type);
const totalBytes = () => state.files.reduce((sum, x) => sum + x.file.size, 0);
const mb = (bytes) => (bytes / 1048576).toFixed(1);

function addFiles(list) {
  $('#error').hidden = true;
  const { maxFiles, maxUploadBytes } = SPEC.limits;
  for (const file of list) {
    if (!isAllowed(file)) { showError(t('errType')); continue; }
    if (state.files.length >= maxFiles) { showError(t('errTooMany', { max: maxFiles })); break; }
    if (totalBytes() + file.size > maxUploadBytes) { showError(t('errTotal', { max: mb(maxUploadBytes) })); break; }
    state.files.push({ file, url: URL.createObjectURL(file), kind: file.type.startsWith('image/') ? 'image' : 'audio' });
  }
  renderEvidence();
}

function removeFile(i) {
  URL.revokeObjectURL(state.files[i].url);
  state.files.splice(i, 1);
  renderEvidence();
}

function renderEvidence() {
  $('#evidence').replaceChildren(...state.files.map((x, i) => {
    const li = el('li', '', `ev ev-${x.kind}`);
    const media = document.createElement(x.kind === 'image' ? 'img' : 'audio');
    media.src = x.url;
    if (x.kind === 'image') media.alt = x.file.name;
    else media.controls = true;
    const del = el('button', '✕', 'ev-remove');
    del.type = 'button';
    del.setAttribute('aria-label', `${t('remove')}: ${x.file.name}`);
    del.addEventListener('click', () => removeFile(i));
    li.append(media, el('span', x.file.name, 'ev-name small'), del);
    return li;
  }));
  const meta = $('#evidence-meta');
  meta.hidden = state.files.length === 0;
  meta.textContent = t('evidenceMeta', { n: state.files.length, mb: mb(totalBytes()), max: mb(SPEC.limits.maxUploadBytes) });
}

function clearFiles() {
  state.files.forEach((x) => URL.revokeObjectURL(x.url));
  state.files = [];
  renderEvidence();
}

$('#add-images').addEventListener('click', () => $('#images').click());
$('#add-audio').addEventListener('click', () => $('#audios').click());
['#images', '#audios'].forEach((sel) => $(sel).addEventListener('change', (e) => {
  addFiles([...e.target.files]);
  e.target.value = '';
}));

const drop = $('#composer');
drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
drop.addEventListener('dragleave', (e) => { if (!drop.contains(e.relatedTarget)) drop.classList.remove('dragover'); });
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('dragover');
  addFiles([...e.dataTransfer.files]);
});

// Paste screenshots straight from the clipboard
document.addEventListener('paste', (e) => {
  const images = [...(e.clipboardData?.items || [])].filter((i) => i.type.startsWith('image/')).map((i) => i.getAsFile());
  if (!images.length) return;
  e.preventDefault();
  addFiles(images);
});

if (navigator.clipboard?.read) {
  $('#paste-image').hidden = false;
  $('#paste-image').addEventListener('click', async () => {
    $('#error').hidden = true;
    try {
      const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
      const images = [];
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((ty) => ty.startsWith('image/'));
        if (type) images.push(new File([await item.getType(type)], `pasted-${stamp}-${images.length + 1}.${type.split('/')[1]}`, { type }));
      }
      if (!images.length) throw new Error('no image');
      addFiles(images);
    } catch {
      showError(t('pasteImageFail'));
    }
  });
}

// ---------- Recording ----------
$('#record').addEventListener('click', async () => {
  const btn = $('#record');
  if (state.recorder) { state.recorder.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const type = (rec.mimeType || 'audio/webm').split(';')[0];
      const ext = type.includes('mp4') ? 'm4a' : type.split('/')[1];
      addFiles([new File(chunks, `recording-${new Date().toTimeString().slice(0, 8).replace(/:/g, '')}.${ext}`, { type })]);
      state.recorder = null;
      btn.textContent = t('record');
      btn.classList.remove('recording');
      $('#record-status').textContent = '';
    };
    rec.start();
    state.recorder = rec;
    btn.textContent = t('stop');
    btn.classList.add('recording');
    $('#record-status').textContent = t('recording');
  } catch {
    $('#record-status').textContent = t('micDenied');
  }
});

// ---------- Submit ----------
function showError(msg) {
  $('#error').textContent = msg;
  $('#error').hidden = false;
}

function setLoading(on) {
  $('#loading').hidden = !on;
  $('#submit').disabled = on;
  $('#submit').textContent = on ? t('checking') : t('checkBtn');
}

$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#error').hidden = true;
  $('#result').hidden = true;
  stopSpeaking();

  const fd = new FormData();
  fd.append('lang', state.lang);
  const text = $('#text').value.trim();
  if (!text && !state.files.length) return showError(t('errEmpty'));
  if (text) fd.append('text', text);
  state.files.forEach((x) => fd.append('files', x.file));
  state.checkedText = text;
  state.checkedFiles = state.files.length;

  setLoading(true);
  try {
    const res = await fetch('/api/analyze', { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429 || res.status === 503) throw Object.assign(new Error(t('errBusy')), { busy: true });
    if (!res.ok) throw new Error(data.error || t('errNetwork'));
    renderResult(data);
  } catch (err) {
    const network = err instanceof TypeError;
    const offline = network || err.busy ? offlineResult(text, state.lang) : null;
    state.offlineReason = network ? 'offlineNet' : 'offlineBusy';
    if (offline) renderResult(offline);
    else showError(network ? t('errNetwork') : err.message);
  } finally {
    setLoading(false);
  }
});

$('#full-check').addEventListener('click', () => $('#form').requestSubmit());
window.addEventListener('online', () => {
  if (state.result?.offline && !$('#submit').disabled) $('#form').requestSubmit();
});

// ---------- Result ----------
function renderXray(text, phrases) {
  const ranges = highlightRanges(text, phrases);
  $('#xray-wrap').hidden = ranges.length === 0;
  if (!ranges.length) return;
  const nodes = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) nodes.push(document.createTextNode(text.slice(pos, start)));
    nodes.push(el('mark', text.slice(start, end)));
    pos = end;
  }
  if (pos < text.length) nodes.push(document.createTextNode(text.slice(pos)));
  $('#xray').replaceChildren(...nodes);
}

function renderResult(r) {
  const verdict = Object.hasOwn(SPEC.verdicts, r.verdict) ? r.verdict : SPEC.fallbackVerdict;
  const v = SPEC.verdicts[verdict];
  $('#verdict').className = `verdict ${verdict}`;
  $('#verdict-icon').textContent = v.icon;
  $('#verdict-label').textContent = pick(v.label);
  $('#verdict-type').textContent = r.scam_type || '';
  $('#confidence-num').textContent = `${r.confidence}%`;
  $('#summary').textContent = r.summary || '';
  $('#summary').hidden = !r.summary;
  $('#offline-note').hidden = !r.offline;
  if (r.offline) {
    const files = state.checkedFiles ? ` ${t('offlineFiles', { n: state.checkedFiles })}` : '';
    $('#offline-reason').textContent = t(state.offlineReason || 'offlineNet') + files;
  }

  const flags = r.red_flags || [];
  $('#flags').replaceChildren(...flags.map((f) => {
    const cat = SPEC.redFlagCategories[f.category] ?? SPEC.redFlagCategories[SPEC.fallbackCategory];
    const li = el('li');
    li.append(el('strong', `${cat.icon} ${f.title}`));
    if (f.evidence) li.append(el('q', f.evidence));
    li.append(el('span', f.explanation));
    return li;
  }));
  $('#flags-wrap').hidden = flags.length === 0;

  const tactics = (r.tactics || []).filter((id) => SPEC.tactics[id]);
  $('#tactics').replaceChildren(...tactics.map((id) => {
    const tac = SPEC.tactics[id];
    const li = el('li');
    li.append(el('span', tac.icon, 'tactic-icon'), el('strong', pick(tac.label)), el('span', pick(tac.lesson)));
    return li;
  }));
  $('#tactics-wrap').hidden = tactics.length === 0;

  const evidence = [...flags.map((f) => f.evidence), ...quickScan(state.checkedText).hits.map((h) => h.match)];
  renderXray(state.checkedText, verdict === 'SAFE' ? [] : evidence);

  $('#steps').replaceChildren(...(r.next_steps || []).map((s) => el('li', s)));

  state.readAloud = r.read_aloud || r.summary || '';
  state.resultLang = r.lang || state.lang;
  state.result = { ...r, verdict };
  $('#speak').hidden = !('speechSynthesis' in window) || !state.readAloud;
  $('#lost-money').hidden = verdict === 'SAFE';
  renderReport(state.result);
  $('#result').hidden = false;
  $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('#result').focus({ preventScroll: true });
}

// ---------- Community: share a warning (result only, never the user's content) ----------
$('#share').addEventListener('click', async () => {
  const r = state.result;
  if (!r) return;
  const v = SPEC.verdicts[r.verdict];
  const type = r.scam_type ? ` – ${r.scam_type}` : '';
  const tricks = (r.tactics || []).map((id) => `${SPEC.tactics[id].icon} ${pick(SPEC.tactics[id].label)}`).join(' · ');
  const text = [`${v.icon} Kavach: ${pick(v.label)}${type}`, r.summary, tricks, '', t('shareTail')].filter((x) => x !== undefined && x !== null).join('\n');
  const url = location.origin;
  if (navigator.share) {
    try { await navigator.share({ title: 'Kavach', text, url }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
});

$('#lost-money').addEventListener('click', () => {
  document.querySelector('input[name="lost"][value="yes"]').checked = true;
  updateComplaint();
  const urgent = $('#urgent');
  urgent.open = true;
  urgent.scrollIntoView({ behavior: 'smooth', block: 'start' });
  urgent.querySelector('summary').focus({ preventScroll: true });
});

// ---------- Report: ready-to-file complaint, routed to the right authority ----------
const pad = (n) => String(n).padStart(2, '0');
const localNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const prettyDate = (v) => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const moneyLost = () => document.querySelector('input[name="lost"]:checked')?.value === 'yes';
const currentIncident = () => ({ ...state.result.incident, platform: $('#r-platform').value });

function renderPlatformOptions() {
  const sel = $('#r-platform');
  const current = sel.value;
  sel.replaceChildren(...Object.entries(SPEC.platforms).map(([id, p]) => {
    const o = el('option', pick(p.label));
    o.value = id;
    return o;
  }));
  if (current) sel.value = current;
}

function renderIncidentIds(incident) {
  const items = Object.entries(SPEC.incidentFields).filter(([k]) => incident[k]?.length).map(([k, f]) => {
    const li = el('li');
    li.append(el('span', `${f.icon} ${pick(f.label)}`, 'id-label'), el('span', incident[k].join(', '), 'id-value'));
    return li;
  });
  $('#incident-ids').replaceChildren(...(items.length ? items : [el('li', t('noneFound'), 'muted small')]));
}

function renderChannels() {
  const incident = currentIncident();
  $('#channels').replaceChildren(...reportPlan(incident, { moneyLost: moneyLost() }).map((id) => {
    const ch = SPEC.reportChannels[id];
    const label = `${ch.icon} ${pick(ch.label)}`;
    let action;
    if (ch.email) {
      action = el('a', label, 'channel-btn');
      const subject = `Phishing / fraud website report: ${incident.urls[0] || ''}`;
      action.href = `mailto:${ch.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent($('#complaint').value)}`;
    } else if (ch.href) {
      action = el('a', label, 'channel-btn');
      action.href = ch.href;
      if (ch.href.startsWith('http')) { action.target = '_blank'; action.rel = 'noopener noreferrer'; }
      if (ch.copy) action.addEventListener('click', () => copyComplaint(t('copiedOpen')));
    } else {
      action = el('strong', label, 'channel-btn static');
    }
    const li = el('li', '', 'channel');
    li.append(action, el('span', pick(ch.hint), 'small muted'));
    return li;
  }));
}

function updateComplaint() {
  if (!state.result || $('#report').hidden) return;
  document.querySelectorAll('#report .loss').forEach((n) => { n.hidden = !moneyLost(); });
  const details = {
    moneyLost: moneyLost(),
    amount: $('#r-amount').value.trim(),
    utr: $('#r-utr').value.trim(),
    paidAt: prettyDate($('#r-paid').value),
    incidentAt: prettyDate($('#r-when').value),
    name: $('#r-name').value.trim(),
    mobile: $('#r-mobile').value.trim(),
  };
  $('#complaint').value = buildComplaint({
    incident: currentIncident(), details, result: state.result, evidenceCount: state.checkedFiles, text: state.checkedText,
  });
  renderChannels();
}

function renderReport(r) {
  $('#report').hidden = r.verdict === 'SAFE';
  if ($('#report').hidden) return;
  $('#r-platform').value = r.incident.platform;
  // Prefer the timestamp read from the evidence; otherwise assume it just happened
  if (!$('#r-when').value && !r.incident.incident_date) $('#r-when').value = localNow();
  renderIncidentIds(r.incident);
  updateComplaint();
}

function toast(msg) {
  const n = $('#report-toast');
  n.textContent = msg;
  n.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { n.hidden = true; }, 6000);
}

async function copyComplaint(msg = t('copied')) {
  const text = $('#complaint').value;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    $('#complaint').select();
    document.execCommand('copy');
  }
  toast(msg);
}

$('#report').addEventListener('input', (e) => {
  if (e.target.id === 'complaint') renderChannels();
  else updateComplaint();
});
$('#copy-complaint').addEventListener('click', () => copyComplaint());
$('#save-complaint').addEventListener('click', () => {
  const blob = new Blob([$('#complaint').value], { type: 'text/plain;charset=utf-8' });
  const a = el('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kavach-complaint-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// ---------- Read aloud ----------
function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  $('#speak').textContent = t('listen');
}

function pickVoice(langTag) {
  const voices = speechSynthesis.getVoices();
  const base = langTag.split('-')[0];
  return voices.find((v) => v.lang === langTag)
    || voices.find((v) => v.lang.startsWith(base))
    // Marathi voices are rare; Hindi voices read Devanagari reasonably well
    || (base === 'mr' ? voices.find((v) => v.lang.startsWith('hi')) : null);
}

$('#speak').addEventListener('click', () => {
  if (speechSynthesis.speaking) { stopSpeaking(); return; }
  const u = new SpeechSynthesisUtterance(state.readAloud);
  u.lang = SPEC.languages[state.resultLang]?.tts || 'en-IN';
  const voice = pickVoice(u.lang);
  if (voice) u.voice = voice;
  u.rate = 0.9;
  u.onend = u.onerror = () => { $('#speak').textContent = t('listen'); };
  speechSynthesis.speak(u);
  $('#speak').textContent = t('stopListen');
});
if ('speechSynthesis' in window) speechSynthesis.getVoices();

$('#again').addEventListener('click', () => {
  stopSpeaking();
  state.result = null;
  $('#result').hidden = true;
  setText('');
  clearFiles();
  ['#r-amount', '#r-utr', '#r-paid', '#r-when'].forEach((sel) => { $(sel).value = ''; });
  document.querySelector('input[name="lost"][value="no"]').checked = true;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------- Practice: spot the scam ----------
function renderQuiz(answered = null) {
  const q = SPEC.quiz[state.quiz.i % SPEC.quiz.length];
  $('#quiz-msg').textContent = q.text;
  $('#quiz-score').textContent = state.quiz.total ? `${t('quizScore')}: ${state.quiz.right}/${state.quiz.total}` : '';
  document.querySelectorAll('#quiz [data-answer]').forEach((b) => { b.disabled = answered !== null; });
  const fb = $('#quiz-feedback');
  fb.hidden = answered === null;
  $('#quiz-next').hidden = answered === null;
  if (answered === null) return;
  const right = answered === q.answer;
  const v = SPEC.verdicts[q.answer];
  fb.className = `quiz-feedback ${right ? 'right' : 'wrong'}`;
  const tricks = q.tactics.map((id) => {
    const li = el('li');
    li.append(el('span', SPEC.tactics[id].icon, 'tactic-icon'), el('strong', pick(SPEC.tactics[id].label)), el('span', pick(SPEC.tactics[id].lesson)));
    return li;
  });
  const list = el('ul', '', 'tactics');
  list.append(...tricks);
  fb.replaceChildren(el('strong', `${right ? t('quizRight') : t('quizWrong')} ${v.icon} ${pick(v.label)}`), el('p', pick(q.why)), ...(tricks.length ? [list] : []));
}

document.querySelectorAll('#quiz [data-answer]').forEach((b) => b.addEventListener('click', () => {
  const q = SPEC.quiz[state.quiz.i % SPEC.quiz.length];
  state.quiz.total += 1;
  if (b.dataset.answer === q.answer) state.quiz.right += 1;
  state.quiz.answered = b.dataset.answer;
  renderQuiz(b.dataset.answer);
  $('#quiz-next').focus();
}));

$('#quiz-next').addEventListener('click', () => {
  state.quiz.i += 1;
  state.quiz.answered = null;
  renderQuiz();
});

// ---------- Init ----------
let saved = null;
try { saved = localStorage.getItem('kavach-lang'); } catch { /* private mode */ }
const browser = (navigator.language || 'en').slice(0, 2);
applyLang(saved || browser);

let large = false;
try { large = Boolean(localStorage.getItem('kavach-large')); } catch { /* private mode */ }
setLargeText(large);

// Text shared from another app (WhatsApp/SMS → Share → Kavach) via the PWA share target
const params = new URLSearchParams(location.search);
const shared = ['title', 'text', 'url'].map((k) => params.get(k)).filter(Boolean).join('\n').trim();
if (shared) {
  history.replaceState(null, '', location.pathname);
  setText(shared);
  $('#form').requestSubmit();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
