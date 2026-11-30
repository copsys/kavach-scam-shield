# Kavach: AI Scam Shield for Every Indian — Project Brief

**Hackathon:** Build with Gemini: Pune Metro Edition (Kaggle)
**Track:** Main Track
**Theme:** Civic and Community Tools (citizen services, accessibility, local languages)
**Status:** In progress

## Problem
Online fraud is one of India's fastest-growing crimes. "Digital arrest" calls, fake KYC SMS messages, UPI collect-request scams and fake job offers target elderly people, students and first-time internet users across Pune and India. Most victims can't tell a scam from a genuine message until the money is gone.

## Solution
Kavach lets anyone check a suspicious message before acting on it.

**Input:** a screenshot (SMS, WhatsApp, UPI request or email), a short call recording, or pasted text.

**Output:**
| Field | Description |
|---|---|
| Verdict | Safe, Suspicious or Scam, with a confidence level |
| Red flags | Urgency, impersonation, fake links, payment requests |
| Next steps | Don't pay, block the sender, call 1930, report on cybercrime.gov.in |

Results are explained in Marathi, Hindi or English, with read-aloud for elderly users.

## Architecture (planned)
1. The browser UI uploads an image, audio or text to the backend.
2. The Cloud Run backend calls the Gemini API server-side, so the API key is never exposed.
3. Gemini reads the multimodal input and returns a structured JSON verdict.
4. The UI shows the verdict, red flags and next steps in the language the user chose, with text-to-speech.

## Tools
Google AI Studio, Antigravity, Gemini (multimodal input, reasoning, structured output, multilingual output), Google Cloud Run.

## What's next
WhatsApp forward-to-check, a browser extension, and a community feed of trending scam patterns.

## Links
- Source repository: https://github.com/copsys/kavach-scam-shield
