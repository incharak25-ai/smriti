# SMRITI Implementation & Verification Report (Phase 13)

**Actual Project Directory**: `/Users/incharak/Downloads/smriti` (`/Users/incharak/Downloads/Smriti-main` does **not** exist on disk)  
**Git Remote & Branch**: `origin https://github.com/incharak25-ai/smriti.git` on `* main`  
**Base Commit**: `f8b076b` (`Organize Smriti project and prepare production-ready source structure`)  
**Uncommitted Changes**: Modified 16 tracked files and added new backend/Flutter modules & tests (verified via `git status --short`; zero secrets committed)  
**Verification Date**: 2026-12-25  

---

## 1. Original Project Architecture

- **Backend (`backend/`)**: Express 5 + Mongoose 9 API (`server.js`, `dev_server.js`), handling caregivers, patients, reminders, cognitive games (ML proxy), WhatsApp webhooks, and v1 `MemoryEntry` / `DailyMemorySummary` diaries without structured person profiles or categorized A–J memory verification.
- **Web Frontend (`frontend/`)**: React 19 + Vite 8 PWA implementing Personal Memory Bank, Ask Saathi, Caregiver Portal, 5 Games, and `i18next` (`en`/`as`/`hi`/`kn`).
- **Flutter Mobile (`smriti_mobile/`)**: Flutter / Dart app using Riverpod, Dio, `flutter_secure_storage`, `shared_preferences`, and `webview_flutter` (solely for `assets/web_3d/index.html` Three.js Living World). Had Auth HUD, Daily Care reminders, 5 Games, and local Story/Photo Vault, but lacked Person Profiles, Long-Term Memory Bank API integration, Ask Saathi retrieval, Daily/Weekly Gist, Video Diary, Caregiver Portal, Settings, and Kannada localization.

---

## 2. Final Project Architecture

Flutter (`smriti_mobile/`) is upgraded as the **primary native mobile frontend** communicating over JWT-authenticated Dio REST calls with the Express/MongoDB backend:

- **Flutter Client (`smriti_mobile/`)**: Native Flutter widgets across `app/`, `core/`, `features/`, `shared/`, and `localization/` (`en.json`, `kn.json`). `webview_flutter` remains strictly scoped to `LivingWorld3DView` (`assets/web_3d/index.html`), and `smritiRouteObserver` (`RouteObserver<PageRoute<dynamic>>`) pauses background WebGL rendering whenever a sub-screen covers `PatientHomeScreen`.
- **Express + MongoDB Backend (`backend/`)**: Preserves existing endpoints while adding strict JWT isolation, `Person` profiles, categorized `Memory` records (Categories A–J) with 128-dim semantic embeddings & confidence gating, `Conversation` audio/video tracking with consent & pending identity confirmation, hybrid retrieval (`memoryRetrievalService.js`), Daily/Weekly Memory Gists (`summarizationService.js`), and Gemini + deterministic NLP fallbacks. `dev_server.js` auto-creates `.mongo_storage` if missing and honors `PORT` and `HOST` environment overrides.

---

## 3. Exact Flutter Folder Structure

```text
smriti_mobile/
├── android/app/src/main/
│   ├── AndroidManifest.xml (wires @xml/network_security_config)
│   └── res/xml/network_security_config.xml (cleartext HTTP limited to 10.0.2.2, 127.0.0.1, localhost)
└── lib/
    ├── main.dart
    ├── app_config.dart
    ├── app/
    │   ├── app.dart (navigatorObservers: [smritiRouteObserver])
    │   ├── router.dart
    │   └── theme.dart
    ├── core/
    │   ├── constants/ (app_assets.dart, app_colors.dart, app_theme.dart)
    │   ├── errors/ (app_error.dart)
    │   ├── network/ (api_endpoints.dart, api_exception.dart, dio_client.dart)
    │   ├── services/ (app_audio_service.dart)
    │   ├── storage/ (secure_storage_service.dart)
    │   └── utilities/ (localization_service.dart)
    ├── features/
    │   ├── ask_saathi/ (data/, domain/, presentation/)
    │   ├── authentication/ (data/, domain/, presentation/)
    │   ├── caregiver_portal/ (presentation/)
    │   ├── daily_summary/ (data/, domain/, presentation/)
    │   ├── dashboard/ (presentation/dashboard_hub_sheet.dart)
    │   ├── family_portal/ (presentation/)
    │   ├── games/ (data/, domain/, presentation/)
    │   ├── home/ (presentation/patient_home_screen.dart, authenticated_landing_screen.dart, widgets/)
    │   ├── living_world/ (domain/, presentation/)
    │   ├── memory_bank/ (data/, domain/, presentation/)
    │   ├── memory_retrieval/ (presentation/)
    │   ├── person_profiles/ (data/, domain/, presentation/)
    │   ├── reminders/ (data/, domain/, presentation/)
    │   ├── settings/ (presentation/)
    │   ├── stories/ (data/, domain/, presentation/)
    │   ├── video_diary/ (presentation/)
    │   └── voice_recording/ (data/, presentation/)
    ├── localization/ (en.json, kn.json)
    └── shared/widgets/ (smriti_cards.dart)
```

---

## 4. Exact Backend Folder Structure

```text
backend/
├── server.js
├── dev_server.js
├── seed.js
├── package.json
├── .env.example
├── jobs/ (reminderCron.js)
├── middleware/ (auth.js)
├── models/
│   ├── Caregiver.js, ChatMessage.js, Conversation.js
│   ├── DailyMemorySummary.js, DailySummary.js
│   ├── GameSession.js, Memory.js, MemoryBankPhoto.js, MemoryEntry.js
│   ├── Person.js, Reminder.js, User.js, patient.js
├── routes/
│   ├── auth.js, caregiverRoutes.js, conversations.js
│   ├── gameRoutes.js, memories.js, memoryRoutes.js
│   ├── patientRoutes.js, persons.js, reminderRoutes.js
│   ├── saathi.js, summaries.js, translationRoutes.js, whatsappWebhook.js
├── services/
│   ├── aiService.js, geminiService.js
│   ├── memoryExtractionService.js, memoryRetrievalService.js, memoryService.js
│   ├── mlService.js, patientChatService.js
│   ├── personIdentificationService.js, speechService.js
│   ├── summarizationService.js, translationService.js, whatsappService.js
├── tests/ (smokeTest.js, memorySystemTest.js)
├── uploads/memories/
└── utils/ (difficulty.js, token.js)
```

---

## 5. Features Already Present Before Changes

- Caregiver & Patient JWT authentication (`caregiverRoutes.js`, `patientRoutes.js`, `SecureStorageService`, `DioClient`).
- Express endpoints for reminders, cognitive games, WhatsApp webhook, daily `node-cron` reminders, and Bhashini translation/TTS proxy.
- Flutter 3D Living World (`LivingWorld3DView` WebView + native HUD), 5 Cognitive Games, Daily Care screen, and `MyStoriesScreen`.
- Backend v1 `MemoryEntry` & `DailyMemorySummary` routes (`/api/memories/:patientId/*`) used by React frontend.

---

## 6. Features Newly Implemented

1. **Structured Long-Term Memory System (Categories A–J)**: `Memory.js`, `memoryExtractionService.js` (Gemini JSON + deterministic NLP fallback, uncertain-fact confidence gating `status: 'needs_confirmation'`, 128-dim semantic embeddings, `correctionHistory`, configurable `retentionDays`, `sharedWithFamily` permissions).
2. **Person Memory Profiles & Identity Confirmation**: `Person.js`, `personIdentificationService.js`, `/api/persons/*` (create, edit, search, view history, delete, merge duplicates, natural recall reminder generation, consent-gated speaker identification, explicit identity confirmation).
3. **Conversations & Protected Audio/Video Media**: `Conversation.js`, `/api/conversations/*`, `speechService.js` (recording consent check, disk persistence with JWT-protected `/media/:filename` streaming, transcription fallback, structured extraction).
4. **Intelligent Hybrid Retrieval & Grounded Ask Saathi**: `memoryRetrievalService.js`, `/api/saathi/ask`, `/api/memories/search` (person resolution + temporal parsing + keyword/stem + cosine embedding similarity + category/dateKey filtering; honest refusal when unrecorded).
5. **Daily & Weekly Memory Gist**: `summarizationService.js`, `/api/summaries/*` (Today, Yesterday, Weekly Overview, Searchable Memory Timeline).
6. **Backend Auth Hardening**: Removed `mock.jwt.` and unverified `jwt.decode` bypasses in `authenticateCaregiver`; added `resolveAuthorizedPatient` across all memory, person, conversation, summary, and Saathi routes.
7. **Flutter Native Application Upgrades & Stability Fixes**: Wired `smritiRouteObserver` to pause background WebGL during route navigation, fixed `PatientHomeScreen` compact HUD pill layout to prevent overlap with `GreetingPanel`, pinned `Save Person`/`Save Memory` sheet headers above scroll content, added `network_security_config.xml` for emulator loopback HTTP, and added Patient Sign-Up, `DashboardHubSheet`, `PersonProfilesScreen`, `MemoryBankScreen`, `MemoryRetrievalScreen`, `DailySummaryScreen`, `AskSaathiScreen`, `VoiceDiaryScreen`, `VideoDiaryScreen`, `FamilyPortalScreen`, `CaregiverDashboardScreen`, and `SettingsScreen` (`en.json` / `kn.json`).

---

## 7. Features Still Incomplete / Scope Notes

- **In-App Video Player Widget**: `VideoDiaryScreen` records/picks, consents, uploads, transcribes, and lists saved video diaries via `/api/conversations`, without an inline MP4 player widget (`VoiceDiaryScreen` has in-app `.m4a` playback).
- **Acoustic Biometric Voiceprint Model**: Optional speaker recognition uses consent-gated `speakerLabel` mapping rather than neural speaker-embedding inference.
- **Live Gemini API Responses Locally**: `GEMINI_API_KEY` was unset (`configured=false`), so verification exercised the deterministic NLP + vector-similarity fallback path.
- **Emulator Interactive Form & Hardware Media Capture**: Creating Ananya via modal `BottomSheet` form on emulator and recording live hardware mic/camera streams on headless AVD were **NOT TESTED** interactively via emulator touch (covered via backend HTTP tests, `memorySystemTest.js`, and Flutter tests).

---

## 8. Database Schema & Key API Endpoints

- **Schemas**: `Person` (`userId`, `name`, `relationship`, `location`, `occupation`, `familyDetails`, `preferences`, `importantFacts`, `confirmedByUser`, `voicePrintConsent`, `interactionCount`, indexes on `{ userId, name }`, `{ userId, lastInteractionAt }`, `{ userId, relationship }`), `Memory` (`memoryId`, `userId`, `personId`, `content`, `category` A–J, `confidenceScore`, `status`, `dateKey`, `sharedWithFamily`, `retentionDays`, 128-dim `embedding`, `correctionHistory`), `Conversation` (`userId`, `personId`, `mediaType`, `mediaUrl`, `recordingConsentGiven`, `transcript`, `extractedMemoryIds`, `dateKey`), `DailyMemorySummary` (`DailySummary.js`).
- **Endpoints**: `/api/auth/patient/signup|login|me|preferences`, `/api/caregivers/signup|login`, `/api/persons/*`, `/api/memories` + `/api/memories/search` + `/api/memories/:id/share|confirm`, `/api/conversations/*` + `/api/conversations/media/:filename`, `/api/summaries/*`, `/api/saathi/ask`, `/api/patients/:id/reminders`, `/api/game-sessions/:patientId`.

---

## 9. Live HTTP & Day 1 → Restart → Day 2 Memory Verification (Running `node dev_server.js`)

Executed against isolated local WiredTiger MongoDB (`dev_server.js` started on `127.0.0.1:5005`, stopped via `SIGTERM`, restarted cleanly on the same `dbPath`, then restored cleanly):

| Check | Result | Observed Output |
| :--- | :--- | :--- |
| **Day 1 Setup (`POST /api/auth/patient/signup`, `/api/persons`, `/api/memories`, `/api/conversations`)** | **PASS** | Signup Patient A (`201`), Patient B (`201`), Caregiver (`201`), Person `Ananya` (`201`), 2 memories (`201`), audio conversation (`201`), video conversation (`201`). |
| **Hard Server Restart Persistence & Day 2 Ask Saathi (`POST /api/saathi/ask`)** | **PASS** | After restart: `"What is my daughter's name?"` -> `200` returning `"Ananya is your daughter. They lives in Mysore and works as a teacher..."`; `"What did I tell you about her visit?"` -> `200` returning the Sunday visit + sweets memories. |
| **Retrieval by Person, Date (`dateKey`), & Event (`visit`)** | **PASS** | `GET /api/memories?personId=<id>` -> `200` (`count: 3`); `/api/memories/search?dateKey=2026-12-24` -> `200` (`matchedMemories: 1`); `/api/memories/search?q=visit` -> `200` (`matchedMemories: 2`). |
| **Daily Summary & Relationship Correction** | **PASS** | `GET /api/summaries/2026-12-24` -> `200` (`has_summary: true`); `PATCH /api/persons/:id` corrected relationship (`Friend` -> `Daughter` / `Elder Daughter`, `200`). |
| **Backend Automated Suites (`tests/memorySystemTest.js` & `tests/smokeTest.js`)** | **PASS** | `memorySystemTest.js`: all 7 backend/security suites passed; `smokeTest.js`: 3 checks passed (58 JS syntax checks, Gemini config validation with hidden key, Kannada Unicode tokenization). *(Note: `smokeTest.js` live `/config-status` check is gated on `BACKEND_URL` / port `5000`; `/api/config-status` is `/api/memories/config-status`.)* |

---

## 10. Android Emulator Verification (`Pixel_7` AVD → `http://10.0.2.2:5005`)

Tested on booted `Pixel_7` emulator with isolated local `dev_server.js` (`PORT=5005 HOST=0.0.0.0` to avoid macOS `ControlCe` AirPlay Receiver on TCP `*:5000`), inspecting live screenshots and `adb logcat` `[DIO]` traces (`32` patient HTTP log lines + caregiver login flow):

| Flow / Screen | Result | Observed Evidence |
| :--- | :--- | :--- |
| **Role Selection & Custom Backend URL** | **PASS** | Configured `http://10.0.2.2:5005` in Backend Environment dialog; `10.0.2.2` cleartext allowed cleanly via `network_security_config.xml`. |
| **Caregiver Login & Caregiver Portal** | **PASS** | Logged in `dr.ananya@smriti.in` (`POST /api/caregivers/login -> 200`); rendered Caregiver Dashboard with Keystore JWT session (`emu_01_caregiver_portal.png`). |
| **Patient Signup & Dashboard Navigation** | **PASS** | Signed up `EmuUser` / PIN `2468` (`POST /api/auth/patient/signup -> 201`), loaded `GET /patients/.../reminders -> 200`, opened `Memory Hub` 3x3 grid sheet & Bottom Dock cleanly with `0` ANRs and `0` fatal exceptions. |
| **3D Living World & Cognitive Games** | **PASS** | Rendered `Living Sanctuary`, switched to `Chai Table` camera preset, triggered `Familiar Object` interactive hotspot modal, and opened `Cognitive Brain Games` (`GET /game-sessions/... -> 200`). |
| **Person Profiles (`People`)** | **PASS** | Opened screen (`GET /persons -> 200`); empty/search UI rendered cleanly (`v10_01_people.png`). |
| **Memory Bank & Daily Gist** | **PASS** | Opened `Memory Bank` (`GET /memories -> 200`, category filters A–J) and `Daily Gist` (`GET /summaries -> 200`, Today/Yesterday/Weekly cards + timeline) (`v10_02_memory_bank.png`, `v10_03_daily_summary.png`). |
| **Voice Diary & Video Diary UI** | **PASS** | Both screens opened cleanly, loaded `/persons` & `/conversations` (`200`), and displayed recording/consent/person/sharing controls (`v10_04_voice_diary.png`, `v10_05_video_diary.png`). |
| **Memory Search & Family Portal** | **PASS** | Opened `Intelligent Memory Search` and `Family` (`GET /memories?scope=family -> 200`) (`v10_06_memory_search.png`, `v10_07_family_portal.png`). |
| **Settings & Kannada Switching** | **PASS** | Switched `English` <-> `ಕನ್ನಡ (Kannada)`, synced `PATCH /api/auth/preferences -> 200`, displayed `ಸೆಟ್ಟಿಂಗ್‌ಗಳು` / `ಭಾಷೆ` and confirmation snackbar (`v10_08b_settings_kn.png`). |
| **My Stories, Daily Care & Ask Saathi** | **PASS** | Opened `My Stories` (`GET /patients/.../photos -> 200`), `Daily Care` (`Today's Progress 3 of 7 Done`), and tapped Ask Saathi chip (`POST /api/saathi/ask -> 200`, honest unrecorded reply `v10_12b_ask_saathi_reply.png`). |
| **On-Emulator `Add Person`/`Add Memory` Sheet Typing & Live Mic/Video Capture** | **NOT TESTED** | Android `UiTestAutomationBridge` returned `ERROR: null root node` when dumping modal sheets with `TextField`s; headless emulator lacks real mic/camera capture verification (underlying APIs verified via HTTP). |

---

## 11. Flutter Test & Build Status + APK Size Analysis

All commands run in `/Users/incharak/Downloads/smriti/smriti_mobile` on the final frozen codebase:

| Check / Build Artifact | Result | Exact Measurement |
| :--- | :--- | :--- |
| `flutter analyze` | **PASS** | `0` issues (`ran in 3.6s`) |
| `flutter test` | **PASS** | `50` passed, `0` failed across all 8 test files |
| `flutter build apk --debug` | **PASS** | `build/app/outputs/flutter-apk/app-debug.apk`: **`177,105,023` bytes** (~168.9 MiB) |
| `flutter build apk --release` | **PASS** | `build/app/outputs/flutter-apk/app-release.apk`: **`75,436,923` bytes** (~71.9 MiB) |
| `flutter build appbundle --release` | **FAIL** | Exit code `1`: `Release app bundle failed to strip debug symbols from native libraries` (Gradle `bundleRelease` NDK strip failure on host; prior pre-edit AAB was stale and excluded). |

**Why `app-debug.apk` is ~177 MB (Exact Zip Breakdown)**:
- **Native Libraries (`lib/`, `121,491,976` B stored uncompressed across 3 ABIs)**: `lib/x86_64/libflutter.so` (`37,941,088` B), `lib/arm64-v8a/libflutter.so` (`36,747,440` B), `lib/armeabi-v7a/libflutter.so` (`31,275,592` B), plus debug Vulkan validation layer `lib/arm64-v8a/libVkLayer_khronos_validation.so` (`15,253,960` B).
- **Flutter Debug Assets (`assets/`, `114,070,014` B raw / `48,450,205` B compressed)**: `kernel_blob.bin` (`77,579,592` B raw / `23,919,996` B compressed), `isolate_snapshot_data` (`10,953,198` B raw / `4,172,706` B compressed), plus bundled 3D/media assets (`potted_plant_01.bin` `5,345,188` B raw / `2,818,213` B comp, `anniversary_lounge_1k.hdr` `1,612,616` B raw / `1,360,843` B comp, `wife_sunita.png` `1,024,851` B).
- **DEX & Resources**: `dex` (`15,406,000` B raw / `5,983,235` B compressed across `classes*.dex`); `res` (`429,922` B raw / `326,032` B comp).
- **In Release Mode (`app-release.apk`, `75,436,923` B — 57.4% smaller)**: `kernel_blob.bin`, `isolate_snapshot_data`, `libVkLayer_khronos_validation.so`, and extra debug dexes disappear; `lib/` drops to `54,461,120` B (AOT `libflutter.so` + `libapp.so` across all 3 ABIs), `assets/` drops to `19,685,785` B compressed (`23,899,901` B raw), and `classes.dex` drops to `699,737` B compressed. Building with `--split-per-abi` would reduce per-device release downloads by ~2/3 without removing any features.

---

## 12. Security Verification Results

| Security Control | Result | Observed Evidence |
| :--- | :--- | :--- |
| **JWT Authentication & Mock Bypass Rejection** | **PASS** | Unauthenticated `GET /api/memories` -> `401`; spoofed `Authorization: Bearer mock.jwt.fake.token` -> `401`. |
| **Patient-Level Data Isolation** | **PASS** | Patient B (`VerifyPatientB`) querying Patient A's person (`404`), memories (`0` records returned), and conversation (`404`) cannot read Patient A's data. |
| **Caregiver Authorization** | **PASS** | Caregiver without patient assignment calling `GET /api/memories?patientId=<pidA>` -> `403`. |
| **Protected Media Authorization** | **PASS** | Unauthenticated `/api/conversations/media/<file>` -> `401`; Patient B -> `403`; owning Patient A -> `200` (`28` bytes streamed). |
| **Sharing & Revocation** | **PASS** | `PATCH /api/memories/:id/share` `{sharedWithFamily: true}` exposes in `?scope=family` (`count: 1`); setting `false` revokes immediately (`count: 0`). |
| **No Exposed Gemini API Keys / Safe Network Config** | **PASS** | `memorySystemTest.js` + `smokeTest.js` verified zero `AIza` / `GEMINI_API_KEY` literals in `smriti_mobile/lib/`; `network_security_config.xml` sets global `cleartextTrafficPermitted="false"` with loopback exception scoped solely to `10.0.2.2`, `127.0.0.1`, and `localhost`. |

---

## 13. Known Bugs / Warnings & Operational Notes

1. **macOS AirPlay Port 5000 Collision**: macOS `ControlCe` binds TCP `*:5000` (AirPlay Receiver). On a Mac host, run `PORT=5005 HOST=0.0.0.0 node dev_server.js` (and set Custom Backend URL `http://10.0.2.2:5005` in the app) or disable AirPlay Receiver.
2. **`flutter build appbundle --release` NDK Strip Error**: `bundleRelease` fails at `stripReleaseDebugSymbols` on this host; `flutter build apk --release` builds cleanly (`rc=0`).
3. **Gradle Warnings**: 3 transitive Java 8 source/target deprecation warnings during Android builds.
4. **`auth_backend_verification_test.dart`**: Exercises remote `smriti-backend.onrender.com` and logs an expected HTTP `400` negative-credential case before passing.

---

## 14. Exact Commands to Run the Application & Tests

```bash
# 1. Start local persistent MongoDB + Express backend (use PORT=5005 on macOS if AirPlay uses 5000)
cd /Users/incharak/Downloads/smriti/backend
PORT=5005 HOST=0.0.0.0 node dev_server.js

# 2. Run backend verification suites
cd /Users/incharak/Downloads/smriti/backend
node tests/smokeTest.js
node tests/memorySystemTest.js

# 3. Run Flutter analysis, tests, APK builds, or launch on Android emulator
cd /Users/incharak/Downloads/smriti/smriti_mobile
flutter analyze
flutter test
flutter build apk --debug
flutter build apk --release
flutter run
```
