# Kavach: AI Scam Shield for Every Indian

> **Status: in progress.** Entry for the Kaggle *Build with Gemini: Pune Metro Edition* hackathon. The code, live demo and video will be added here as they are built.

Check any suspicious message, screenshot or call with Gemini. Kavach gives a clear verdict and next steps in Marathi, Hindi or English.

## Why
Online fraud is one of India's fastest-growing crimes. "Digital arrest" calls, fake KYC SMS messages, UPI collect-request scams and fake job offers target elderly people, students and first-time internet users. Most victims can't tell a scam from a genuine message until the money is gone.

## What it does
Upload a screenshot (SMS, WhatsApp, UPI request or email), a short call recording, or paste text. Kavach returns:
- **Verdict:** Safe, Suspicious or Scam, with a confidence level
- **Red flags found:** urgency, impersonation, fake links, payment requests
- **What to do next:** don't pay, block the sender, call 1930, report on cybercrime.gov.in

Results are explained in Marathi, Hindi or English, with read-aloud for elderly users.

## Planned stack
- Google AI Studio / Antigravity
- Gemini multimodal input (screenshots, audio)
- Gemini structured output for the verdict and explanation
- Server-side Gemini API calls (the key is never exposed in the browser)
- Deployment on Google Cloud Run

## Roadmap
- [ ] Gemini analysis backend (Cloud Run)
- [ ] Web UI with upload, paste and read-aloud
- [ ] Marathi, Hindi and English output
- [ ] Video demo
- [ ] Later: WhatsApp forward-to-check, browser extension, community feed of trending scams
