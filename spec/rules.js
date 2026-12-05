// Pure, dependency-free rules derived from the spec. Runs in the browser and in Node.
import { SPEC } from './kavach.spec.js';

const compiled = SPEC.signals.map((s) => ({ ...s, re: new RegExp(s.pattern, 'iu') }));

/** Instant offline scan: which spec signals appear in the text, and an overall risk level. */
export function quickScan(text, spec = SPEC) {
  const hits = [];
  const trust = [];
  if (typeof text !== 'string' || !text.trim()) return { hits, trust, score: 0, level: 'LOW' };
  const signals = spec === SPEC ? compiled : spec.signals.map((s) => ({ ...s, re: new RegExp(s.pattern, 'iu') }));
  for (const s of signals) {
    const m = s.re.exec(text);
    if (m) (s.weight < 0 ? trust : hits).push({ id: s.id, category: s.category, tactic: s.tactic || null, weight: s.weight, match: m[0], index: m.index });
  }
  const score = Math.max(0, [...hits, ...trust].reduce((sum, h) => sum + h.weight, 0));
  const level = score >= spec.riskLevels.HIGH ? 'HIGH' : score >= spec.riskLevels.MEDIUM ? 'MEDIUM' : 'LOW';
  return { hits, trust, score, level };
}

const str = (v, max = 600) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Coerce any model output into a result that conforms to the spec (never trust the model blindly). */
export function normalizeResult(raw, text = '', spec = SPEC) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const verdict = Object.hasOwn(spec.verdicts, r.verdict) ? r.verdict : spec.fallbackVerdict;
  const confidence = Math.round(Math.max(0, Math.min(100, Number(r.confidence) || 0)));
  const redFlags = (Array.isArray(r.red_flags) ? r.red_flags : [])
    .filter((f) => f && typeof f === 'object' && (str(f.title) || str(f.explanation)))
    .slice(0, spec.limits.maxRedFlags)
    .map((f) => ({
      category: Object.hasOwn(spec.redFlagCategories, f.category) ? f.category : spec.fallbackCategory,
      title: str(f.title, 120),
      evidence: str(f.evidence, 300),
      explanation: str(f.explanation),
    }));
  const tactics = [...new Set((Array.isArray(r.tactics) ? r.tactics : []).filter((x) => Object.hasOwn(spec.tactics, x)))];
  const steps = (Array.isArray(r.next_steps) ? r.next_steps : []).map((s) => str(s, 300)).filter(Boolean).slice(0, spec.limits.maxNextSteps);
  const scamType = str(r.scam_type, 80);
  return {
    verdict,
    confidence,
    scam_type: /^none$/i.test(scamType) ? '' : scamType,
    summary: str(r.summary),
    red_flags: redFlags,
    tactics,
    next_steps: steps,
    read_aloud: str(r.read_aloud, 1200),
    incident: normalizeIncident(r.incident, text, spec),
  };
}

/** Result built from the quick scan alone, used when the AI cannot be reached. */
export function offlineResult(text, lang, spec = SPEC) {
  const { hits, level } = quickScan(text, spec);
  if (level === 'LOW') return null; // never claim "safe" without the AI
  const pick = (o) => o[lang] ?? o.en;
  const byCategory = new Map();
  for (const h of hits) if (!byCategory.has(h.category)) byCategory.set(h.category, h);
  return {
    offline: true,
    lang,
    verdict: level === 'HIGH' ? 'SCAM' : 'SUSPICIOUS',
    confidence: level === 'HIGH' ? 70 : 50,
    scam_type: '',
    summary: '',
    red_flags: [...byCategory.values()].slice(0, spec.limits.maxRedFlags).map((h) => {
      // The generic fallback category reads better as its tactic, e.g. "Secrecy"
      const useTactic = h.category === spec.fallbackCategory && h.tactic;
      const src = useTactic ? spec.tactics[h.tactic] : spec.redFlagCategories[h.category];
      return { category: h.category, title: pick(src.label), evidence: h.match, explanation: pick(useTactic ? src.lesson : src.hint) };
    }),
    tactics: [...new Set(hits.map((h) => h.tactic).filter(Boolean))],
    next_steps: pick(spec.offlineSteps),
    read_aloud: '',
    incident: normalizeIncident(null, text, spec),
  };
}

/** Non-overlapping [start, end) ranges of risky phrases in the text, for the "Scam X-ray" view. */
export function highlightRanges(text, phrases) {
  if (typeof text !== 'string' || !text) return [];
  const lower = text.toLowerCase();
  const ranges = [];
  for (const p of phrases) {
    const needle = typeof p === 'string' ? p.trim().toLowerCase() : '';
    if (needle.length < 2) continue;
    let from = 0;
    let i;
    while ((i = lower.indexOf(needle, from)) !== -1) {
      ranges.push([i, i + needle.length]);
      from = i + needle.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}

// ---------- Incident details & reporting ----------

const ID_PATTERNS = {
  phone_numbers: /(?:\+91[\s-]?|\b0?)[6-9]\d{4}[\s-]?\d{5}\b|\+(?!91)\d{1,3}[\s-]?\d{6,12}\b/g,
  emails: /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g,
  // UPI handles have no dot after the @ (e.g. name@okaxis), which separates them from emails
  upi_ids: /\b[\w.-]{2,}@[a-z][a-z0-9]{1,20}\b(?![.\w@])/gi,
  urls: /\bhttps?:\/\/[^\s<>"'`]+|\b(?:bit\.ly|tinyurl\.com|t\.me|wa\.me|cutt\.ly|is\.gd|rb\.gy)\/[^\s<>"'`]+|\bwww\.[^\s<>"'`]+/gi,
  amounts: /₹\s?\d[\d,]*(?:\.\d+)?|\b(?:rs\.?|inr)\s?\d[\d,]*(?:\.\d+)?/gi,
  bank_accounts: /\b(?:a\/c|account|acct|acc)(?:\s*(?:no|number))?\.?[\s:#-]*(\d{9,18})\b/gi,
};

const cleanId = (s) => s.trim().replace(/[.,;:!?)\]]+$/, '');
const idKey = (v) => {
  const k = v.toLowerCase().replace(/[\s-]/g, '');
  // +91 98765 43210, 09876543210 and 9876543210 are the same Indian mobile number
  return /^\+?\d{10,13}$/.test(k) ? k.replace(/^\+?(?:91|0)(?=\d{10}$)/, '') : k;
};
const uniq = (list, max) => {
  const seen = new Map();
  for (const v of list) {
    const key = v && idKey(v);
    if (key && !seen.has(key)) seen.set(key, v);
  }
  return [...seen.values()].slice(0, max);
};

/** Regex safety net: identifiers visible in plain text (the AI also reads screenshots/audio). */
export function extractIdentifiers(text, spec = SPEC) {
  const out = Object.fromEntries(Object.keys(spec.incidentFields).map((k) => [k, []]));
  if (typeof text !== 'string' || !text) return out;
  for (const [field, re] of Object.entries(ID_PATTERNS)) {
    const found = [...text.matchAll(re)].map((m) => cleanId(m[1] ?? m[0]));
    out[field] = uniq(found, spec.limits.maxIdentifiers);
  }
  out.upi_ids = out.upi_ids.filter((u) => !out.emails.some((e) => e.toLowerCase().startsWith(u.toLowerCase())));
  return out;
}

/** Coerce the model's incident block and merge in regex-found identifiers. */
export function normalizeIncident(raw, text = '', spec = SPEC) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const extracted = extractIdentifiers(text, spec);
  const incident = {
    platform: Object.hasOwn(spec.platforms, r.platform) ? r.platform : spec.fallbackPlatform,
    claimed_identity: str(r.claimed_identity, 120),
    summary_en: str(r.summary_en, 1200),
    incident_date: str(r.incident_date, 60),
  };
  for (const field of Object.keys(spec.incidentFields)) {
    const fromAi = (Array.isArray(r[field]) ? r[field] : []).map((v) => str(v, 200)).filter(Boolean);
    incident[field] = uniq([...fromAi, ...extracted[field]], spec.limits.maxIdentifiers);
  }
  return incident;
}

const CONDITIONS = {
  always: () => true,
  moneyLost: (_i, ctx) => Boolean(ctx.moneyLost),
  hasPhone: (i) => i.phone_numbers.length > 0,
  hasUrl: (i) => i.urls.length > 0,
};

/** Which authorities to contact, in priority order, for this incident. */
export function reportPlan(incident, ctx = {}, spec = SPEC) {
  return Object.entries(spec.reportChannels)
    .filter(([, ch]) => CONDITIONS[ch.when]?.(incident, ctx))
    .map(([id]) => id);
}

/** Plain-English complaint text ready to paste into cybercrime.gov.in or read out on 1930. */
export function buildComplaint({ incident, details = {}, result = {}, evidenceCount = 0, text = '' }, spec = SPEC) {
  const blank = '__________';
  const platform = spec.platforms[incident.platform]?.label.en ?? 'Other';
  const scamType = result.scam_type && /^[\x20-\x7E]+$/.test(result.scam_type) ? result.scam_type : 'online fraud';
  const lines = [
    `Subject: Cyber fraud complaint – ${scamType} via ${platform}`,
    '',
    'Respected Sir/Madam,',
    '',
    details.moneyLost
      ? 'I wish to report a cyber fraud in which I have lost money. I request urgent action to freeze the money and block the fraudster.'
      : 'I wish to report a cyber fraud attempt so that the fraudster can be blocked before others are cheated. I have not made any payment.',
    '',
    'What happened:',
    incident.summary_en || 'I received the suspicious message quoted below and believe it is a fraud attempt.',
  ];
  if (incident.claimed_identity) lines.push(`The sender claimed to be: ${incident.claimed_identity}.`);

  lines.push('', 'Incident details:', `- Platform: ${platform}`, `- Date and time of incident: ${details.incidentAt || incident.incident_date || blank}`);
  for (const [field, meta] of Object.entries(spec.incidentFields)) {
    if (incident[field]?.length) lines.push(`- ${meta.label.en}: ${incident[field].join(', ')}`);
  }

  if (details.moneyLost) {
    lines.push('', 'Money lost:', `- Amount: ${details.amount ? `Rs ${details.amount}` : blank}`,
      `- Transaction ID / UTR: ${details.utr || blank}`, `- Date and time of payment: ${details.paidAt || blank}`);
  }

  const quoted = text.trim().slice(0, 1500);
  if (quoted) lines.push('', evidenceCount ? 'Additional details from me:' : 'Original message received:', `"${quoted}"`);
  if (evidenceCount) lines.push('', `Evidence: ${evidenceCount} screenshot(s)/recording(s) are attached with this complaint.`);

  lines.push('', 'I request you to block the above number(s), UPI ID(s), account(s) and website(s) and take necessary legal action.',
    '', 'Thanking you,', `Name: ${details.name || blank}`, `Mobile: ${details.mobile || blank}`);
  return lines.join('\n');
}
