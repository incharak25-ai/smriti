<div align="center">

# SMRITI (স্মৃতি / स्मृति / ಸ್ಮೃತಿ)

### AI-Powered Cognitive Care, Personal Memory Bank & Companion Platform for Elderly Dementia Care

[![React 19](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%208-blue.svg)](https://react.dev/)
[![Node.js & Express 5](https://img.shields.io/badge/Backend-Express%205%20%2B%20MongoDB-green.svg)](https://expressjs.com/)
[![Google Gemini AI](https://img.shields.io/badge/AI-Google%20Gemini%20%40google%2Fgenai-8E75B2.svg)](https://ai.google.dev/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-VitePWA%20%2B%20IndexedDB-purple.svg)](https://web.dev/progressive-web-apps/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## 1. Project Overview

**Smriti** is a full-stack web (and companion Flutter mobile) cognitive care platform designed for elderly patients experiencing early-to-moderate memory loss, along with their family members and clinical caregivers. It brings together tactile patient authentication, daily medication and wellness routines, five culturally grounded cognitive games, an interactive 3D living-world home environment with graceful WebGL fallback, a Personal Memory Bank with voice/video diary recording, chronological memory continuity, and multilingual conversational retrieval via **Saathi** powered by Google Gemini (`@google/genai`).

---

## 2. Problem Statement

Elderly patients with mild cognitive impairment or early dementia frequently struggle with:
- Fragmented daily care tracking across medicines, meals, hydration, and family check-ins.
- Loss of short-term episodic context across consecutive days (*"What did I do yesterday?"*).
- Language and accessibility barriers in English-centric health applications.
- Unreliable internet connectivity and complex password-based interfaces.

Smriti addresses these challenges with an accessible, offline-resilient, multilingual interface that records daily spoken memories, keeps personal memory continuity anchored to local calendar dates (`Asia/Kolkata`), and provides caregivers visibility only into memories explicitly shared by the patient.

---

## 3. Objectives

- Provide an elderly-friendly, tactile interface (4-digit PIN keypad, WebAuthn biometrics option, adjustable font scaling, voice read-aloud).
- Preserve daily episodic memories through one-tap audio and video diaries, speech-to-text transcription, daily AI summaries, and **Yesterday's Story** greetings.
- Enable **Ask Saathi** memory-grounded conversational question answering without fabricating unrecorded events.
- Enforce strict patient privacy and family-sharing controls (private by default, per-memory share/revoke toggles).
- Support regional Indian languages end-to-end—including **Kannada (`ಕನ್ನಡ`)**, **Assamese (`অসমীয়া`)**, **Bengali (`বাংলা`)**, **Hindi (`हिन्दी`)**, and **English**—with resilient offline/deterministic fallbacks when cloud AI credentials or connectivity are unavailable.

---

## 4. Key Features

- **Personal Memory Bank (`Tell Me About My Day`):**
  - Record voice (`audio/webm` / WebM/Opus) or video (`video/webm`) diaries with pause, resume, stop, preview, edit, and save workflows.
  - Persistent storage on local disk (`backend/uploads/memories/`) paired with MongoDB metadata (`MemoryEntry`, `DailyMemorySummary`), and synchronized deletion of both DB documents and media files.
  - AI speech-to-text transcription via Gemini multimodal (`POST /api/memories/:patientId/transcribe`) preserving original spoken scripts (including Kannada `ಕನ್ನಡ`) alongside live browser `SpeechRecognition` and manual editing fallbacks.
  - **Yesterday's Story** chronological continuity (`Asia/Kolkata` timezone) and **Personal Memory Timeline** search, filter, playback, transcript editing, and deletion.
- **Ask Saathi & Patient Companion (`Saathi`):**
  - **Ask Saathi** panel (`POST /api/memories/:patientId/ask-saathi`) retrieves matching patient memories/daily summaries and responds in the user's language, returning `"I don't have that memory recorded yet..."` (localized) when no memory exists.
  - Floating **Smriti Assistant** (`POST /api/patients/:id/chat`) answers daily schedule, medication, doctor, family, and recent memory questions via text or voice upload.
- **Patient Care, 3D World & Cognitive Games:**
  - Interactive Three.js 3D living environment (`Home3DCanvas`) with clean context lifecycle cleanup and automatic 2D fallback when WebGL is unavailable.
  - Five cognitive games (`Market Day Basket`, `Daily Routine Sequencer`, `Faces & Family Recall`, `Sound & Rhythm Match`, `Odd One Out`) with adaptive difficulty and session telemetry.
  - 10-slot daily reminders and browser notifications, family photo reminiscence vault, and WhatsApp companion bot webhook (`backend/routes/whatsappWebhook.js`).
- **Caregiver Portal & Explicit Memory Sharing:**
  - Caregiver dashboard, patient clinical detail views, cognitive game telemetry charts, and overdue reminder alerts.
  - Family/caregiver access strictly filters `MemoryEntry` queries by `sharedWithFamily: true` (`GET /api/memories/:patientId/shared`), while private recordings remain inaccessible to other accounts.

---

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Web App** | React 19, Vite 8, React Router v7, Tailwind CSS v4, Lucide React, Recharts, Three.js |
| **Internationalization** | `i18next`, `react-i18next`, locale bundles (`en`, `as`, `hi`, `kn`) |
| **Offline & PWA** | `vite-plugin-pwa`, Workbox (`generateSW`), IndexedDB (`idb`) |
| **Backend API** | Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `node-cron` |
| **Database** | MongoDB (`mongodb-memory-server` WiredTiger for zero-config local dev, MongoDB Atlas in production) |
| **Generative AI** | Official Google Gemini SDK (`@google/genai`) via shared `backend/services/geminiService.js` |
| **Voice & Speech** | Web Speech API (`SpeechRecognition` / `speechSynthesis`), optional Bhashini/ML translation proxy |
| **Linting & Verification** | `oxlint`, Node `--check`, `backend/tests/smokeTest.js`, Puppeteer (`puppeteer-core`) |
| **Mobile Companion** | Flutter / Dart project in `smriti_mobile/` (optional companion workspace) |

---

## 6. System Architecture

```text
  Browser / PWA (http://127.0.0.1:5173)
  ├── React 19 UI + Three.js 3D Scene + IndexedDB Cache
  ├── Vite /api Proxy ──▶ Express 5 API (http://127.0.0.1:5000)
  │                        ├── auth.js (JWT + role/patient isolation)
  │                        ├── memoryRoutes.js / patientRoutes.js / caregiverRoutes.js / gameRoutes.js
  │                        ├── geminiService.js (@google/genai shared client + fallback cascade)
  │                        ├── memoryService.js & patientChatService.js
  │                        └── Local Media Disk (backend/uploads/memories/)
  └── MongoDB (127.0.0.1:27017/SIH or Atlas via MONGO_URI)
```

*(Using Vite's `/api` proxy in development avoids macOS port `5000` AirPlay/`AirTunes` `localhost` IPv6 conflicts by routing browser API requests cleanly to `127.0.0.1:5000`.)*

---

## 7. Project Folder Structure

```text
Smriti/
├── frontend/                  # React 19 + Vite PWA web application
│   ├── public/                # Icons, branding & 3D assets
│   ├── scripts/               # Build & branding helper scripts
│   ├── src/
│   │   ├── assets/
│   │   ├── components/        # 3D scene, Memory Bank, Saathi chatbot, navigation
│   │   ├── context/           # AppContext (auth, patient state, language selection)
│   │   ├── data/              # Regional languages, fixtures
│   │   ├── locales/           # en.json, as.json, hi.json, kn.json
│   │   ├── pages/             # patient/ and caregiver/ portals
│   │   ├── services/          # api.js & journeyEngine.js
│   │   └── utils/             # speechUtils, voiceEngine, offlineDb, authUtils
│   ├── package.json
│   ├── vite.config.js
│   └── README.md
├── backend/                   # Express 5 + MongoDB REST API
│   ├── jobs/                  # Daily reminder cron job
│   ├── middleware/            # JWT authentication
│   ├── models/                # Mongoose schemas
│   ├── routes/                # REST endpoints & WhatsApp webhook
│   ├── services/              # Shared geminiService.js, memoryService.js, patientChatService.js
│   ├── scripts/               # Seed/screenshot/PDF generation utilities
│   ├── tests/                 # Automated backend smoke tests (npm test)
│   ├── uploads/memories/      # Local media directory (gitignored)
│   ├── dev_server.js          # Local dev server (MongoDB + Express)
│   ├── server.js              # Production Express entry point
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── docs/
│   ├── architecture/          # Architecture PDFs
│   ├── project-documentation/ # Clinical research, dossier & presentation decks
│   └── screenshots/           # UI gallery (18 screenshots)
├── experiments/               # Standalone 3D prototype assets
├── smriti_mobile/             # Flutter mobile companion workspace
├── ml_bridge.py               # Python ML engine bridge utility
├── requirements.txt           # Python dependencies for ml_bridge.py
├── deploy.sh                  # Full-stack deployment script
├── render.yaml                # Render backend deployment config
├── vercel.json                # Vercel frontend deployment config
├── .env.example               # Root environment variables template
├── .gitignore
├── LICENSE
└── README.md
```

---

## 8. Supported Languages

Smriti includes active dropdown support and backend prompt/fallback routing for:
- **Kannada (`ಕನ್ನಡ`, `kn`)** — Active UI localization (`frontend/src/locales/kn.json`), `kn-IN` speech recognition/TTS selection, Kannada Gemini chat/memory retrieval prompts, Kannada Unicode search tokenization, and verbatim Kannada script audio transcription (`ಕನ್ನಡ`).
- **Assamese (`অসমীয়া`, `as`)** — Full UI localization (`as.json`), voice/subtitle guards, and Gemini/fallback support.
- **Bengali (`বাংলা`, `bn`)** — Active language selector support, `bn-IN` speech routing, and Gemini multilingual responses.
- **Hindi (`हिन्दी`, `hi`)** — Full UI localization (`hi.json`), `hi-IN` speech recognition/synthesis, and Gemini/fallback support.
- **English (`en`)** — Default localization (`en.json`) and complete AI/memory workflows.
- **Bodo (`brx`) & Manipuri (`mni`)** — Listed as active options in the regional language catalog alongside pipeline languages marked "Soon".

---

## 9. Gemini AI Integration

All backend Gemini calls run through a single centralized module at `backend/services/geminiService.js`:
- **SDK:** Official `@google/genai` (`^2.19.0`).
- **API Key Security:** Read exclusively from server-side `process.env.GEMINI_API_KEY` (never exposed in frontend bundles, browser responses, or logs; errors automatically redact key patterns).
- **Model Cascade:** Defaults to `gemini-3.5-flash-lite` with automatic fallback to `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-2.5-flash`, and `gemini-flash-latest` (configurable via optional `GEMINI_MODEL`).
- **Graceful Fallback:** When `GEMINI_API_KEY` is missing or quota-limited, transcription preserves live browser `SpeechRecognition` or returns an explicit configuration notice, while Saathi falls back cleanly to retrieval-grounded synthesis over MongoDB records without crashing.

---

## 10. Installation & Environment Setup

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (optional locally — `backend/dev_server.js` automatically manages a persistent local MongoDB WiredTiger instance via `mongodb-memory-server`)
- **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/apikey)) for live Gemini AI features

### Install Dependencies

```bash
# 1. Backend dependencies
cd backend
npm install

# 2. Frontend dependencies
cd ../frontend
npm install
```

### Configure Environment Variables

Copy `backend/.env.example` (or `.env.example`) to `backend/.env` and populate your real values locally (never commit `backend/.env`):

```bash
cp backend/.env.example backend/.env
```

Required / supported variables in `backend/.env`:
- `PORT=5000`
- `NODE_ENV=development`
- `MONGO_URI=mongodb://127.0.0.1:27017/SIH` (or MongoDB Atlas URI in production)
- `JWT_SECRET=<your_random_secret>`
- `GEMINI_API_KEY=<your_google_ai_studio_api_key>`
- `GEMINI_MODEL=gemini-3.5-flash-lite` *(optional override)*
- `GOOGLE_CLIENT_ID`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `MY_WHATSAPP_NUMBER` *(optional integrations)*

---

## 11. Running the Application

```bash
# Terminal 1 — Start Backend (MongoDB WiredTiger + Express on http://127.0.0.1:5000)
cd backend
npm run dev

# Terminal 2 — Start Frontend (Vite dev server on http://127.0.0.1:5173 with /api proxy)
cd frontend
npm run dev -- --port 5173 --host 127.0.0.1
```

Open `http://127.0.0.1:5173` in Chrome. Demo quick-login patient account: **Ramesh Sharma** (age `74`, PIN `1234`).

For a production build of the frontend:

```bash
cd frontend
npm run build
```

---

## 12. Testing

```bash
# Backend syntax, Gemini safety, and multilingual/Kannada unit smoke checks
cd backend
npm test

# Frontend lint & production bundle verification
cd frontend
npm run lint
npm run build
```

*(When `backend` is running on `127.0.0.1:5000`, `cd backend && npm test` also verifies live `GET /api/memories/config-status` safely without exposing any API key.)*

---

## 13. Security & Privacy Notes

- `.gitignore` excludes `.env`, `backend/.env`, `frontend/.env`, `.env.local`, credentials, database dumps, `node_modules/`, build artifacts (`frontend/dist/`, `smriti_mobile/build/`), `.mongo_storage/`, uploaded media (`backend/uploads/memories/*`), `.DS_Store`, and temporary logs.
- **Production Storage Note:** Locally, recorded audio/video files persist under `backend/uploads/memories/`. For multi-instance or ephemeral cloud hosting (e.g., Render), configure durable object storage (such as S3 or GCS) for media blobs.

---

## 14. Future Enhancements

- Cloud object storage (S3/GCS) adapter for `memoryRoutes.js` audio/video uploads in ephemeral deployments.
- Additional regional Indian language `.json` UI localization files beyond English, Hindi, Assamese, and Kannada.
- Offline background media upload queue when recording without network connectivity.

---

## 15. Screenshots

UI screenshots covering Patient Login, Dashboard, Cognitive Games, Memory Vault, Profile, Caregiver Portal, and Privacy Policy are preserved in [docs/screenshots/](docs/screenshots/).

---

## 16. Contributors & License

Built originally by **Team Design Divas** (Smart India Hackathon 2026 — SIH26003), with continued Personal Memory Bank, Gemini AI (`@google/genai`), Vite PWA/WebGL reliability, and full Kannada (`ಕನ್ನಡ`) engineering enhancements.

Licensed under the [MIT License](LICENSE).
