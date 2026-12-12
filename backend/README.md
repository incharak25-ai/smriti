# Smriti Backend API

Node.js / Express 5 REST backend and MongoDB data layer for the **Smriti** cognitive care, Personal Memory Bank, caregiver monitoring, and Gemini AI companion platform.

## Directory Structure

```text
backend/
├── dev_server.js          # Local dev launcher (MongoDB WiredTiger on 127.0.0.1:27017 + Express on 127.0.0.1:5000)
├── server.js              # Production Express app entrypoint
├── seed.js                # Initial database seed script
├── package.json
├── .env.example           # Environment variable placeholders (never commit .env)
├── jobs/
│   └── reminderCron.js    # Daily reminder cron scheduler
├── middleware/
│   └── auth.js            # Caregiver & patient JWT authentication middleware
├── models/
│   ├── Caregiver.js
│   ├── ChatMessage.js
│   ├── DailyMemorySummary.js
│   ├── GameSession.js
│   ├── MemoryBankPhoto.js
│   ├── MemoryEntry.js
│   ├── Reminder.js
│   └── patient.js
├── routes/
│   ├── caregiverRoutes.js
│   ├── gameRoutes.js
│   ├── memoryRoutes.js    # Memory Bank timeline, media upload/playback, transcribe, Ask Saathi, sharing
│   ├── patientRoutes.js   # Patient CRUD, login, routines, photos, /chat
│   ├── reminderRoutes.js
│   ├── translationRoutes.js
│   └── whatsappWebhook.js
├── services/
│   ├── geminiService.js       # Shared @google/genai client, model cascade, and media payload normalizer
│   ├── memoryService.js       # Daily memories, Asia/Kolkata continuity, Ask Saathi retrieval, Gemini transcription
│   ├── patientChatService.js  # Multilingual Saathi companion chat (Kannada, Assamese, Bengali, Hindi, English)
│   ├── aiService.js           # WhatsApp multi-turn Gemini helper
│   ├── mlService.js           # External ML difficulty/health score proxy & fallback
│   ├── translationService.js  # Speech translation helpers
│   └── whatsappService.js     # Meta WhatsApp Cloud API client
├── scripts/               # Standalone data & documentation helper scripts
├── tests/
│   └── smokeTest.js       # Automated syntax, Gemini config safety, and multilingual unit verification
├── uploads/
│   └── memories/          # Persistent local prototype audio/video storage (gitignored)
└── utils/
    ├── difficulty.js
    └── token.js
```

## Setup & Running

```bash
cd backend
npm install
cp .env.example .env
# Add MONGO_URI, JWT_SECRET, and GEMINI_API_KEY inside backend/.env

# Local development (starts local MongoDB WiredTiger + Express on 127.0.0.1:5000)
npm run dev

# Production (requires external MONGO_URI)
npm start
```

## Running Tests

```bash
cd backend
npm test
```
