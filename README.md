# Kavach: AI Scam Shield for Every Indian

> **Live demo:** [https://kavach-162233544906.asia-south1.run.app/](https://kavach-162233544906.asia-south1.run.app/) — Entry for the *Build with Gemini: Pune Metro Edition* hackathon.

Check any suspicious message, screenshot or call with Gemini. Kavach gives a clear verdict and next steps in Marathi, Hindi or English.

## Why
Online fraud is one of India's fastest-growing crimes. "Digital arrest" calls, fake KYC SMS messages, UPI collect-request scams and fake job offers target elderly people, students and first-time internet users. Most victims can't tell a scam from a genuine message until the money is gone.

## What it does
Upload a screenshot (SMS, WhatsApp, UPI request or email), a short call recording, or paste text. Kavach returns:
- **Verdict:** Safe, Suspicious or Scam, with a confidence level
- **Red flags found:** urgency, impersonation, fake links, payment requests
- **What to do next:** don't pay, block the sender, call 1930, report on cybercrime.gov.in

Results are explained in Marathi, Hindi or English, with read-aloud for elderly users.

## What makes Kavach different
- **Scam X-ray** – the user's own message is shown with the risky words highlighted, so they *see* why it is a scam.
- **Tricks used on you** – names the manipulation (Fear, Hurry, Greed, Fake authority, Secrecy, Fake friendliness) with a one-line lesson. Learning the trick protects against every future variant.
- **Instant, offline warning signs** – a tiny rules engine flags links, OTP/PIN requests, money demands and threats as you type, with no network. If the internet drops, Kavach still gives a quick-check verdict (it never says "safe" without the AI).
- **Spot-the-scam practice** – a 1-minute quiz with real Indian scam patterns to build digital literacy.
- **Golden-hour help** – one tap to 1930, bank blocking steps, evidence checklist.
- **Many proofs, one verdict** – add text plus up to 6 screenshots and call recordings together; Gemini connects them as one incident.
- **Complaint ready in 1 minute** – Kavach pulls the fraudster's phone numbers, UPI IDs, links, accounts and amounts out of the evidence, writes a proper English complaint, and routes the user to the right authority in priority order: 1930 and the bank (if money was lost), cybercrime.gov.in (complaint copied automatically), Chakshu for fraud numbers, and a pre-filled email to CERT-In for fake websites. Personal details never leave the phone.
- **Community** – warn family on WhatsApp (shares only the verdict, never the user's message); install as an app and use Android's *Share → Kavach*.
- **Lightweight** – no frontend framework or build step; 3 runtime dependencies on the server.

## Run locally
```bash
cp .env.example .env        # add your GEMINI_API_KEY from https://aistudio.google.com/apikey
npm install
npm run dev                 # http://localhost:8080
npm test                    # spec conformance tests (no API key needed)
```

## Deploy to Cloud Run
```bash
# Store the key in Secret Manager (one time)
printf '%s' "$GEMINI_API_KEY" | gcloud secrets create gemini-api-key --data-file=-

gcloud run deploy kavach --source . --region asia-south1 \
  --allow-unauthenticated --set-secrets GEMINI_API_KEY=gemini-api-key:latest
```

## Spec-driven architecture
All product behaviour is declared once in [`spec/kavach.spec.js`](spec/kavach.spec.js) and shared by the server and the browser:

| Spec section | Drives |
|---|---|
| `verdicts`, `redFlagCategories`, `tactics` | Gemini response-schema enums, prompt, UI labels/icons in 3 languages |
| `knowledge`, `helplines`, `limits` | Gemini system prompt and output caps |
| `signals`, `riskLevels` | Instant offline scan + hints sent to Gemini |
| `examples`, `quiz`, `offlineSteps` | Example chips, practice quiz, offline result |
| `platforms`, `incidentFields`, `reportChannels` | Incident extraction schema, complaint text, which authority to contact and when |

To add a new scam pattern, language or trick, edit the spec; `npm test` checks every label is translated and every reference is valid.

```mermaid
flowchart LR
  S[spec/kavach.spec.js] --> R[spec/rules.js<br/>quickScan · normalize · highlight]
  S --> G[lib/gemini.js<br/>prompt · schema · fallback model]
  R --> SV[server.js]
  G --> SV
  S --> UI[public/app.js]
  R --> UI
```

## Project layout
- `spec/` – the spec and pure shared rules (served to the browser as ES modules).
- `lib/gemini.js` – builds the Gemini prompt and schema from the spec; falls back to a second model when the first is overloaded.
- `server.js` – thin Express layer: uploads, rate limit, security headers, validates model output against the spec.
- `public/` – static web UI and PWA (service worker, share target). UI strings live in `public/i18n.js`.
- `test/` – `node --test` spec conformance tests.
- `Dockerfile` – container for Cloud Run.

## Stack
- Google AI Studio / Antigravity
- Gemini multimodal input (screenshots, audio)
- Gemini structured output for the verdict and explanation
- Server-side Gemini API calls (the key is never exposed in the browser)
- Deployment on Google Cloud Run

## Roadmap
- [x] Gemini analysis backend (Cloud Run)
- [x] Web UI with upload, paste and read-aloud
- [x] Marathi, Hindi and English output
- [x] Scam X-ray, manipulation tricks, offline quick check, practice quiz
- [x] Installable PWA with Share → Kavach
- [ ] Video demo
- [ ] Later: WhatsApp forward-to-check bot, browser extension, community feed of trending scams
