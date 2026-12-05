# Kindred — Find people carrying the same weight right now.

Kindred is an AI-moderated, peer-to-peer mental wellness support platform where people connect around shared struggles, talk safely in real time, join consent-based audio/video calls, and unwind with tactile mindful games.

> **Note:** Kindred is peer-to-peer support, **not** medical or clinical advice. AI is used strictly for topic routing, real-time abuse/crisis moderation, and grounded active listening when a peer is alone in a circle.

## Key Features
- **AI Topic Placement:** Routes users to matching support circles (or creates a dedicated circle).
- **Real-Time Peer Chat + Gemini Safety Moderator:** Screens messages & images with `gemini-3.5-flash-lite` (3-strike abuse blocking + instant `988` / helpline support for self-harm signals).
- **Kindred Listener (Solo Joiner Companion):** Grounded active listener (`gemini-4-hydrogen` + Google Search) that engages solo joiners and automatically steps back when human peers join.
- **Consent-First Video / Audio Calls:** Users opt into Audio and/or Video calls on sign-in; group calls automatically use the **lowest common consent** (e.g., audio-only if any peer consented to audio only) over native WebRTC.
- **Mindful Tools & Grounding:** 60-second Guided Breathing (`Take a Breather`), Voice-to-Text, Supportive Reactions (`🫂`, `🤍`, `🙏`), and two interactive relaxing games (*Balance the Stones* & *Firefly Shepherd*).

## Run Locally
```bash
GEMINI_API_KEY="your_google_ai_studio_key" PORT=3100 node server.mjs
```
Open `http://localhost:3100`. Demo account: `alex@kindred.app` / `password123`.

## Deploy to Google Cloud Run
```bash
gcloud run deploy kindred \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --min-instances=1 \
  --max-instances=1 \
  --set-env-vars GEMINI_API_KEY="your_google_ai_studio_key"
```
