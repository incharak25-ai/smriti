# SMRITI Project Audit Report (Phase 1 Baseline)

**Project Directory**: `/Users/incharak/Downloads/smriti`  
**Git Branch / Commit**: `main` (`origin/main`) @ `f8b076b` (`Organize Smriti project and prepare production-ready source structure`)  
**Audit Method**: Static code inspection across `backend/`, `smriti_mobile/`, `frontend/`, plus baseline execution of `backend` smoke tests and `smriti_mobile` analyzer & test suite.

---

## 1. Current Architecture

Smriti is currently split across **three codebases** in one monorepo:

1. **Backend (`backend/`)**: Node.js (`v24.14.0`), Express 5 (`^5.2.1`), Mongoose 9 (`^9.9.4`), `@google/genai`, JWT (`jsonwebtoken`), `bcryptjs`, `node-cron`. Connects either to MongoDB Atlas via `MONGO_URI` (`server.js`) or to a local persistent `MongoMemoryServer` instance on port `27017` (`dev_server.js`).
2. **React Web App / PWA (`frontend/`)**: React 19 + Vite 8 + Tailwind CSS v4 + Three.js + `i18next` (`en`, `as`, `hi`, `kn`). Currently the most feature-complete client, including the Personal Memory Bank, Ask Saathi, Daily Summaries, Caregiver Dashboard, and Cognitive Games.
3. **Flutter Mobile App (`smriti_mobile/`)**: Flutter `3.38.3` / Dart `3.10.1` using `flutter_riverpod` (`^2.6.1`), `dio` (`^5.7.0`), `flutter_secure_storage` (`^9.2.2`), `shared_preferences` (`^2.3.2`), `webview_flutter` (Three.js 3D Living World only), `record`, `audioplayers`, `flutter_tts`, `image_picker`. Already exists with native Flutter UI for Auth, 3D Living World HUD, Daily Care Reminders, 5 Cognitive Games, and Story/Photo Vault, but lacks many backend-connected long-term memory features.

---

## 2. Existing Folder Structure (Pre-Upgrade)

```text
smriti/
├── .env.example
├── README.md
├── package.json
├── backend/
│   ├── dev_server.js
│   ├── server.js
│   ├── seed.js
│   ├── jobs/reminderCron.js
│   ├── middleware/auth.js
│   ├── models/ (Caregiver, ChatMessage, DailyMemorySummary, GameSession, MemoryBankPhoto, MemoryEntry, Reminder, patient)
│   ├── routes/ (caregiverRoutes, gameRoutes, memoryRoutes, patientRoutes, reminderRoutes, translationRoutes, whatsappWebhook)
│   ├── services/ (aiService, geminiService, memoryService, mlService, patientChatService, translationService, whatsappService)
│   ├── tests/smokeTest.js
│   ├── uploads/memories/
│   └── utils/ (difficulty, token)
├── frontend/
│   └── src/ (98 files: React pages, components, Three.js 3D world, i18next locales en/as/hi/kn)
└── smriti_mobile/
    ├── android/ (applicationId com.smriti.cognitivecare)
    ├── assets/ (branding, audio, family/market images, web_3d Three.js)
    ├── lib/
    │   ├── main.dart, app_config.dart
    │   ├── core/ (constants, network, services, storage)
    │   └── features/ (authentication, games, home, living_world, reminders, stories)
    └── test/ (7 test files; 43 baseline tests)
```

---

## 3. Implemented Features

### Backend (`backend/`)
- **Caregiver & Patient Auth**: Email/password, Google OAuth, biometric ID registration, PIN login, JWT issuance (`caregiverRoutes.js`, `patientRoutes.js`).
- **Caregiver Clinical APIs**: Patient CRUD, reminders (`reminderRoutes.js`), cognitive game telemetry & ML adaptive difficulty / health scoring proxy (`gameRoutes.js`, `mlService.js`).
- **Personal Memory Bank (v1)**: `MemoryEntry` and `DailyMemorySummary` models (`MemoryEntry.js`, `DailyMemorySummary.js`), disk storage in `backend/uploads/memories/`, Gemini audio/video transcription, daily summary generation, explicit family sharing flags (`memoryRoutes.js`, `memoryService.js`).
- **Multilingual Chatbot & WhatsApp**: `/api/patients/:id/chat` (`patientChatService.js`), `/api/whatsapp/incoming` webhook, daily `node-cron` reminders (`reminderCron.js`), Bhashini/ML translation & synthesis proxy (`translationRoutes.js`).

### Flutter (`smriti_mobile/`)
- **Native Flutter Auth & Token Storage**: `RoleSelectionScreen`, `PatientLoginScreen` (PIN keypad), `CaregiverLoginScreen`, JWT stored via `FlutterSecureStorage` (`SecureStorageService`), Dio Bearer interceptor (`DioClient`).
- **3D Living World + Native HUD**: `LivingWorld3DView` renders `assets/web_3d/index.html` inside `WebViewWidget` (the **only** WebView in Flutter), overlaid by native widgets (`PatientTopHeader`, `GreetingPanel`, `TodaysJourneyPanel`, `CameraPresetsControl`, `BottomNavigationDock`).
- **Daily Care & Reminders**: Native `DailyCareScreen` with `/patients/:id/reminders` fetch and local `SharedPreferences` acknowledgement cache.
- **Cognitive Games**: All 5 games implemented natively (`MarketDayBasket`, `DailyRoutineSequencer`, `FacesFamilyRecall`, `SoundRhythmMatch`, `OddOneOut`).
- **Stories & Photo Vault UI**: `MyStoriesScreen` (Theater / Timeline / Family Vault), `MemoryStudioUploadSheet`, `StoryViewerScreen`, local `.m4a` voice recorder (`VoiceRecordingWidget`), and TTS narration.

---

## 4. Incomplete Features

1. **Structured Long-Term Memory System (Categories A–J & Verification)**:
   - Current `MemoryEntry` covers diary logs (`voice|video|text`), NOT the full 10-category structured memory model (`Personal information`, `Family relationships`, `Friends and acquaintances`, `Important life events`, `Daily activities`, `Medical appointments and reminders`, `Personal preferences`, `Conversations`, `Future plans`, `Promises and commitments`) with confidence gating, uncertain-fact confirmation, or configurable retention.
2. **Person Profiles & Recognition (`Person` model missing)**:
   - Backend has no `Person` schema or `/api/persons` routes; people exist only as raw string arrays (`peopleMentioned`) or photo tags (`MemoryBankPhoto.taggedName`). No add/edit/search/merge duplicate profiles, no interaction history timeline per person, and no user-confirmed identity resolution or speaker-ID consent controls.
3. **Intelligent Hybrid & Semantic Memory Retrieval**:
   - `askSaathiMemories()` uses keyword tokenization + recent-entry scan. No semantic vector embeddings, no dedicated retrieval service separating retrieval from synthesis, and no person-profile + conversation-level lookup.
4. **Flutter Personal Memory Bank, Video Diary, STT & Ask Saathi**:
   - `smriti_mobile` does not call `/api/memories/*` or `/api/patients/:id/chat`.
   - `SaathiCompanionDialog` speaks hardcoded greetings (`en`, `hi`, `as`).
   - `SaathiMemoryDialog` stores reflections only locally in `SharedPreferences`.
   - `MemoryStudioUploadSheet` syncs images to `/patients/:id/photos` but keeps recorded `.m4a` voice files only on local disk without transcription or `/api/memories` sync.
   - No video diary capture/upload/playback flow exists in Flutter.
5. **Flutter Caregiver Portal, Family Portal, Settings & Localization**:
   - `AuthenticatedLandingScreen` is a stub card opening Cognitive Games (no patient roster, clinical reports, or shared-memory viewer).
   - Bottom navigation tabs `Family` and `Profile` reuse Stories or open a sign-out dialog.
   - Flutter lacks `en.json` / `kn.json` localization support.

---

## 5. Broken / Misconfigured Features

1. **Flutter Endpoint Mismatches (`smriti_mobile/lib/core/network/api_endpoints.dart`)**:
   - Calls `/caregivers/register` while backend mounts `POST /api/caregivers/signup`.
   - Calls `/games/sessions` and `/games/sessions/patient/:id` while backend mounts `POST/GET /api/game-sessions` and `GET /api/game-sessions/:patientId` (`backend/server.js`).
   - Lacks `/memories/*`, `/persons/*`, `/conversations/*`, `/summaries/*`, `/saathi/*` definitions.
2. **Environment Configuration (`smriti_mobile/lib/app_config.dart`)**:
   - Defaults to `AppEnvironment.production` (`https://smriti-backend.onrender.com`, `4s` timeout), causing timeouts/failures during local mobile development and tests (observed `400` in baseline test run against Render).
3. **Auth Middleware & Fallback Gaps**:
   - `backend/middleware/auth.js` (`authenticateCaregiver`) still permits legacy `mock.jwt.*` tokens and `jwt.decode` demo fallbacks.
   - `/api/memories/*` uses `optionalAuth`, allowing unauthenticated access on demo-flagged accounts, and `gameRoutes.js` falls back to `Patient.findOne()` when `patientId` is omitted.
   - Flutter `AuthRepository` returns hardcoded mock tokens (`mock.jwt.ramesh.signature`) on network errors, masking real auth failures.

---

## 6. Backend, Database, Flutter & AI Status (Verified at Baseline)

- **Backend Status**: Running `node tests/smokeTest.js` passed **3 checks** (`Syntax check (41 backend JS files)`, `Gemini service config & media validation (configured=false, key hidden)`, `Multilingual & Kannada Unicode tokenization checks`); live HTTP check was skipped because no server was running on port `5000`.
- **Database Status**: `backend/dev_server.js` provides persistent WiredTiger `MongoMemoryServer` storage; system `mongod` is not installed on `PATH`; `backend/.env` is not configured locally.
- **Flutter Status**: `flutter pub get` succeeded, `flutter analyze` reported **No issues found!**, and `flutter test` passed **43 tests** across the 7 existing test files (`43` passed, `0` failed; `auth_backend_verification_test.dart` logged HTTP 400 from remote Render and exercised its offline fallback).
- **AI Integration Status**: Centralized in `backend/services/geminiService.js` using `@google/genai` with model cascade (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.5-flash` → `gemini-2.5-flash` → `gemini-flash-latest`), API-key error sanitization, and deterministic fallbacks when `GEMINI_API_KEY` is absent. No Gemini credentials exist in Flutter source code.
- **Local vs MongoDB Persistence & User Isolation Summary**:
  - **Persists in MongoDB (Backend)**: Patients, Caregivers, Reminders, GameSessions, ChatMessages, MemoryBankPhotos, MemoryEntries, DailyMemorySummaries (plus local disk files under `backend/uploads/memories/`). Survives server restarts via Atlas or `dev_server.js` WiredTiger storage.
  - **Local Only (Flutter)**: Spoken memory reflections (`SharedPreferences`), un-synced `.m4a` voice files (`ApplicationDocumentsDirectory`), game streaks (`SharedPreferences`), custom story cache, default fallback patients/photos/greetings. Does **not** sync long-term memories across devices/restarts unless connected to backend APIs.
  - **WebView Audit**: Only `LivingWorld3DView` (`webview_flutter`) uses HTML/WebView (`assets/web_3d/index.html` Three.js scene). All other Flutter screens are native widgets.

---

## 7. Exact Work Required (Phases 2–13)

1. **Backend Long-Term Memory, Person Profiles & Security Upgrade**:
   - Add Mongoose models: `Person.js`, `Memory.js` (Categories A–J, embeddings, confidence/status, retention, permissions), `Conversation.js` (transcripts, media refs, consent flags, person attribution), and keep existing `patient.js`/`Caregiver.js`/`MemoryEntry.js`/`DailyMemorySummary.js` compatible.
   - Add services: `memoryExtractionService.js`, `personIdentificationService.js`, `memoryRetrievalService.js` (keyword + vector similarity + person + date + category/event + conversation retrieval), `summarizationService.js`, `speechService.js`.
   - Mount & protect routes: `/api/persons`, `/api/memories`, `/api/conversations`, `/api/summaries`, `/api/saathi`, `/api/auth` (aliases preserving existing endpoints), remove unsafe `mock.jwt.` / unauthenticated write fallbacks, enforce strict per-user `patientId` isolation, and protect media routes.
2. **Flutter Architecture & Feature Upgrade (`smriti_mobile/`)**:
   - Reorganize cleanly toward Phase 10 structure (`app/`, `core/`, `features/`, `shared/`, `localization/en.json`, `localization/kn.json`) preserving existing working UI, Three.js 3D Living World, and Cognitive Games.
   - Fix `ApiEndpoints` mismatches and `AppConfig` local dev support.
   - Implement native Flutter modules & backend API integration for: Dashboard (with Today's/Yesterday's Memory Gist & Person recall), Structured Memory Bank (Categories A–J, search, edit, confirm uncertain facts, delete, share permissions & retention), Person Profiles (add, edit, search, view memory/interaction history, delete, merge duplicates, confirm uncertain identity), Audio/Video Diary (record with pause/resume, consent prompts, STT, memory extraction, playback), Intelligent Memory Retrieval & Ask Saathi AI, Family Portal, Caregiver Portal, Settings (English/Kannada localization, privacy/speaker-ID consent, retention).
3. **End-to-End Automated Verification & Android Build**:
   - Execute real Express + persistent MongoDB tests covering Tests 1–6 & 8 (persistence across DB/app restart, `Ananya` 3-memory recall, multi-day continuity, 2-user strict isolation, edit/correction, DB-grounded Ask Saathi, security/credential audit).
   - Run `flutter analyze`, `flutter test`, and `flutter build apk --debug` (Test 7).
   - Document verified results in `SMRITI_IMPLEMENTATION_REPORT.md`.
