# Smriti Frontend (React 19 + Vite PWA)

Patient & Caregiver web application for **Smriti**, built with React 19, Vite 8, Tailwind CSS v4, Three.js, IndexedDB offline caching, and Workbox PWA support.

## Directory Structure

```text
frontend/
├── index.html
├── package.json
├── vite.config.js          # Vite dev/preview proxy (/api -> 127.0.0.1:5000) & VitePWA config
├── .oxlintrc.json
├── public/                 # PWA icons, branding, 3D scene assets
├── scripts/
│   ├── build_3d_bundle.mjs
│   └── generate_branding_assets.mjs
└── src/
    ├── App.jsx             # Routes, ErrorBoundary, floating PatientChatbot
    ├── main.jsx
    ├── i18n.js             # i18next setup (en, as, hi, kn)
    ├── context/
    │   └── AppContext.jsx  # Patient/caregiver session state, language switcher, offline sync
    ├── data/
    │   ├── mockData.js     # Language catalog, regional configs, fallback demo fixtures
    │   ├── mockStories.js
    │   └── regionalData.js
    ├── locales/            # UI translation JSON files (en, as, hi, kn)
    ├── services/
    │   ├── api.js          # Route-aware auth headers, error normalization, REST wrappers
    │   └── journeyEngine.js
    ├── pages/
    │   ├── LandingPage.jsx
    │   ├── PrivacyPolicy.jsx
    │   ├── patient/        # PatientLogin, HomeView/Dashboard, MyStories, Reminders, Games, Family, Profile
    │   └── caregiver/      # CaregiverLogin, Dashboard, PatientDetail, CognitiveGames, Notifications, Profile
    ├── components/
    │   ├── 3d/             # Three.js living-world canvas + graceful WebGL fallback
    │   ├── memories/       # DiaryRecorderModal, YesterdayMemoryCard, PersonalMemoryTimeline, AskSaathiPanel
    │   ├── patient/        # PatientNavShell, PatientChatbot, DailySummaryModal
    │   ├── caregiver/
    │   └── common/
    └── utils/
        ├── authUtils.js
        ├── offlineDb.js
        ├── speechUtils.js
        └── voiceEngine.js
```

## Development, Linting & Build

```bash
cd frontend
npm install

# Start Vite dev server (proxies /api to http://127.0.0.1:5000)
npm run dev -- --port 5173 --host 127.0.0.1

# Lint source files
npm run lint

# Build production bundle + service worker (outputs to frontend/dist/)
npm run build
```
