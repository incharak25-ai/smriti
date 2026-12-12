const mongoose = require('mongoose');
const Patient = require('../models/patient');
const MemoryEntry = require('../models/MemoryEntry');
const DailyMemorySummary = require('../models/DailyMemorySummary');
const MemoryBankPhoto = require('../models/MemoryBankPhoto');
const Reminder = require('../models/Reminder');
const GameSession = require('../models/GameSession');
const {
  isGeminiConfigured,
  extractInlineMediaPart,
  generateWithGeminiFallback
} = require('./geminiService');

const TIMEZONE = 'Asia/Kolkata';

/**
 * Formats any Date (or YYYY-MM-DD string) strictly in Asia/Kolkata (IST) as YYYY-MM-DD.
 */
function formatDateKey(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const d = new Date(dateInput);
  const validDate = Number.isNaN(d.getTime()) ? new Date() : d;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(validDate);
}

function getCurrentKolkataHour() {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    hour12: false
  }).format(new Date());
  const parsed = parseInt(hourStr, 10);
  return Number.isNaN(parsed) ? 9 : parsed;
}

function shiftDateKey(dateKey, deltaDays) {
  const clean = formatDateKey(dateKey);
  const [y, m, d] = clean.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

function getYesterdayDateKey(clientDateKey = null) {
  const todayKey = clientDateKey ? formatDateKey(clientDateKey) : formatDateKey(new Date());
  return shiftDateKey(todayKey, -1);
}

function formatHumanDateLabel(dateKey, todayKey = null) {
  const baseToday = todayKey ? formatDateKey(todayKey) : formatDateKey(new Date());
  const yesterday = shiftDateKey(baseToday, -1);
  if (dateKey === baseToday) return 'Today';
  if (dateKey === yesterday) return 'Yesterday';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function normalizeLangCode(lang) {
  if (!lang || typeof lang !== 'string') return 'en';
  const l = lang.trim().toLowerCase();
  if (l.startsWith('kn') || l.includes('kannada') || l.includes('ಕನ್ನಡ')) return 'kn';
  if (l.startsWith('hi') || l.includes('hindi') || l.includes('हिन्दी')) return 'hi';
  if (l.startsWith('as') || l.includes('assam') || l.includes('অসমীয়া')) return 'as';
  if (l.startsWith('bn') || l.includes('bengali') || l.includes('bangla') || l.includes('বাংলা')) return 'bn';
  return 'en';
}

function getLanguageDisplayName(code) {
  const norm = normalizeLangCode(code);
  if (norm === 'kn') return 'Kannada';
  if (norm === 'hi') return 'Hindi';
  if (norm === 'as') return 'Assamese';
  if (norm === 'bn') return 'Bengali';
  return 'English';
}

const KNOWN_PLACES = [
  'Guwahati', 'Jorhat', 'Shillong', 'Brahmaputra', 'Umiam Lake', 'Elephant Falls',
  'Kaziranga', 'Majuli', 'Tezpur', 'Dibrugarh', 'Sivasagar', 'Cherrapunji',
  'garden', 'veranda', 'courtyard', 'kitchen', 'market', 'temple', 'riverfront',
  'porch', 'park', 'tea garden', 'hospital', 'clinic'
];

const EXPLICIT_MOOD_PATTERNS = [
  { mood: 'Joyful', words: ['happy', 'joy', 'joyful', 'laugh', 'laughed', 'delighted', 'wonderful', 'lovely', 'excited', 'cheerful', 'খুশি', 'আনন্দ', 'खुश'] },
  { mood: 'Grateful', words: ['grateful', 'thankful', 'blessed', 'thank you', 'কৃতজ্ঞ', 'ধন্যবাদ', 'आभारी'] },
  { mood: 'Nostalgic', words: ['nostalgic', 'childhood', 'old days', 'years ago', 'fond memories', 'স্মৃতিকাতৰ', 'पुरानी याद'] },
  { mood: 'Peaceful', words: ['peaceful', 'calm', 'relaxed', 'serene', 'refreshed', 'শান্ত', 'शांत'] },
  { mood: 'Reflective', words: ['reflective', 'thoughtful', 'thinking about', 'wondering', 'চিন্তাশীল'] },
  { mood: 'Tired', words: ['tired', 'exhausted', 'sleepy', 'fatigue', 'थका', 'ভাগৰুৱা'] },
  { mood: 'Anxious', words: ['worried', 'anxious', 'nervous', 'scared', 'lonely', 'चिंतित', 'চিন্তিত'] }
];

/**
 * Only returns a mood when explicitly expressed in the text; returns '' otherwise.
 */
function detectExplicitMoodFromText(text) {
  const lower = (text || '').toLowerCase();
  if (!lower) return '';
  for (const group of EXPLICIT_MOOD_PATTERNS) {
    for (const w of group.words) {
      if (lower.includes(w)) return group.mood;
    }
  }
  return '';
}

const PERSON_STOPWORDS = new Set([
  'today', 'yesterday', 'tomorrow', 'morning', 'afternoon', 'evening', 'night',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december', 'india', 'assam', 'guwahati',
  'shillong', 'jorhat', 'bihu', 'tea', 'water', 'doctor', 'home', 'market', 'walking'
]);

const ACTIVITY_PATTERNS = [
  { regex: /\bwoke up\b/i, label: 'Woke up' },
  { regex: /\b(walk|walking|walked|stroll)\b/i, label: 'Walking' },
  { regex: /\b(call|called|phone|video-called|spoke with|talked to)\b/i, label: 'Phone / Family call' },
  { regex: /\b(doctor|clinic|hospital|checkup|check-up|medicine|tablet|bp)\b/i, label: 'Doctor / Health care' },
  { regex: /\b(vegetable|vegetables|bought|groceries|market|shopping)\b/i, label: 'Bought vegetables / Market' },
  { regex: /\b(tea|chai|breakfast|lunch|dinner|meal|cooked)\b/i, label: 'Tea / Meal' },
  { regex: /\b(music|song|singing|pepa|choir|radio)\b/i, label: 'Music' },
  { regex: /\b(garden|flowers|marigold|orchids)\b/i, label: 'Garden time' },
  { regex: /\b(game|puzzle|recall)\b/i, label: 'Cognitive game' },
  { regex: /\b(photo|photograph|album)\b/i, label: 'Viewed family photos' }
];

function extractEntitiesFromText(text, knownPeople = [], patientLocation = '') {
  const raw = (text || '').trim();
  if (!raw) {
    return { people: [], places: [], tags: [], activities: [] };
  }

  const lower = raw.toLowerCase();
  const peopleSet = new Set();
  const placesSet = new Set();

  // 1. Match known family/caregiver names
  for (const person of knownPeople) {
    if (!person || person.length < 2) continue;
    const parts = person.split(/\s+/).filter(p => p.length > 2 && !['dr.', 'mr.', 'mrs.', 'ms.'].includes(p.toLowerCase()));
    if (lower.includes(person.toLowerCase())) {
      peopleSet.add(person);
    } else if (parts.some(part => new RegExp(`\\b${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(raw))) {
      peopleSet.add(person);
    }
  }

  // 2. Match relation + Name (e.g. "daughter Priya") or relation roles ("my daughter", "the doctor")
  const relationNameMatches = raw.match(/\b(grandson|granddaughter|daughter|son|wife|husband|doctor|caregiver|sister|brother|friend|neighbor|neighbour)\s+([A-Z][a-z]{2,})/g);
  if (relationNameMatches) {
    for (const m of relationNameMatches) {
      const namePart = m.split(/\s+/).pop();
      if (namePart && !PERSON_STOPWORDS.has(namePart.toLowerCase())) peopleSet.add(namePart);
    }
  }

  // 3. Match preposition + Proper Name (e.g. "with Ramesh", "called Sunita", "met Arjun")
  const prepNameMatches = raw.matchAll(/\b(?:with|met|called|saw|visited|from|to|and)\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)/g);
  for (const m of prepNameMatches) {
    const candidate = (m[1] || '').trim();
    if (candidate && !PERSON_STOPWORDS.has(candidate.toLowerCase())) {
      peopleSet.add(candidate);
    }
  }

  // Also capture family role mentions if named relation is used without proper name
  if (/\b(my|our)\s+daughter\b/i.test(raw) || /\bdaughter\s+called\b/i.test(raw)) peopleSet.add('Daughter');
  if (/\b(my|our)\s+son\b/i.test(raw) || /\bson\s+called\b/i.test(raw)) peopleSet.add('Son');
  if (/\b(my|our)\s+grandson\b/i.test(raw)) peopleSet.add('Grandson');
  if (/\b(my|our)\s+wife\b/i.test(raw)) peopleSet.add('Wife');
  if (/\b(doctor|dr\.)\b/i.test(raw)) peopleSet.add('Doctor');

  // 4. Places
  const placesList = [...KNOWN_PLACES];
  if (patientLocation) {
    patientLocation.split(/[,/]/).forEach(part => {
      const clean = part.trim();
      if (clean.length > 2) placesList.push(clean);
    });
  }
  for (const place of placesList) {
    if (lower.includes(place.toLowerCase())) {
      placesSet.add(place.charAt(0).toUpperCase() + place.slice(1));
    }
  }

  // 5. Activities
  const activities = [];
  for (const pat of ACTIVITY_PATTERNS) {
    if (pat.regex.test(raw) && !activities.includes(pat.label)) {
      activities.push(pat.label);
    }
  }

  // 6. Topic tags
  const tagCandidates = [
    { key: 'tea', tag: 'Morning Tea' },
    { key: 'chai', tag: 'Assam Chai' },
    { key: 'walk', tag: 'Walk' },
    { key: 'garden', tag: 'Garden' },
    { key: 'doctor', tag: 'Doctor Visit' },
    { key: 'vegetable', tag: 'Market' },
    { key: 'medicine', tag: 'Medication' },
    { key: 'family', tag: 'Family' },
    { key: 'daughter', tag: 'Family Call' },
    { key: 'music', tag: 'Music' },
    { key: 'bihu', tag: 'Bihu & Culture' },
    { key: 'market', tag: 'Market' },
    { key: 'photo', tag: 'Photos' },
    { key: 'game', tag: 'Brain Games' }
  ];
  const tagsSet = new Set();
  for (const { key, tag } of tagCandidates) {
    if (lower.includes(key)) tagsSet.add(tag);
  }

  return {
    people: Array.from(peopleSet).slice(0, 8),
    places: Array.from(placesSet).slice(0, 6),
    tags: Array.from(tagsSet).slice(0, 6),
    activities: activities.slice(0, 8)
  };
}

/**
 * Splits a transcript into concise bullet clauses suitable for daily summaries.
 */
function buildConciseHighlights(entries = []) {
  const bullets = [];
  for (const entry of entries) {
    const raw = (entry.transcript || '').trim();
    if (!raw) {
      if (entry.title) bullets.push(entry.title);
      continue;
    }
    const sentences = raw
      .split(/(?<=[.!?।])\s+/)
      .map(s => s.trim().replace(/[.!?।]+$/, ''))
      .filter(s => s.length >= 4);

    for (const s of sentences) {
      let clean = s
        .replace(/^today\s+/i, '')
        .replace(/^i\s+/i, '')
        .trim();
      if (clean.length > 0) {
        clean = clean.charAt(0).toUpperCase() + clean.slice(1);
        bullets.push(clean.length > 120 ? `${clean.slice(0, 117).trim()}...` : clean);
      }
      if (bullets.length >= 6) break;
    }
    if (bullets.length >= 6) break;
  }
  return bullets.slice(0, 5);
}

async function resolvePatientDoc(patientInput) {
  if (!patientInput) return null;
  if (typeof patientInput === 'object' && patientInput._id) return patientInput;

  const raw = String(patientInput).trim();
  if (mongoose.connection.readyState === 1) {
    if (mongoose.Types.ObjectId.isValid(raw)) {
      const byId = await Patient.findById(raw);
      if (byId) return byId;
    }
    const lower = raw.toLowerCase();
    if (lower === 'pat-2' || lower.includes('meera')) {
      const m = await Patient.findOne({ name: /Meera/i });
      if (m) return m;
    }
    if (lower === 'pat-3' || lower.includes('biren')) {
      const b = await Patient.findOne({ name: /Biren/i });
      if (b) return b;
    }
    if (lower === 'pat-1' || lower === 'default' || lower.includes('ramesh')) {
      const r = await Patient.findOne({ name: /Ramesh/i }) || await Patient.findOne();
      if (r) return r;
    }
    const byName = await Patient.findOne({
      $or: [{ name: new RegExp(`^${raw}$`, 'i') }, { phoneNumber: raw }]
    });
    if (byName) return byName;
  }
  return null;
}

/**
 * Seeds initial demo memories at most ONCE per demo patient (never re-seeds if deleted).
 * Never generates binary media files and never runs for real newly registered patients.
 */
async function ensureDemoMemoriesSeeded(patient, clientDateKey = null) {
  if (!patient || !patient._id || mongoose.connection.readyState !== 1) return;

  const isDemo = patient.isDemoSeed === true ||
    ['Ramesh Sharma', 'Meera Baruah', 'Biren Das'].includes(patient.name);
  if (!isDemo || patient.demoMemoriesSeeded) return;

  const existingCount = await MemoryEntry.countDocuments({ patientId: patient._id });
  if (existingCount > 0) {
    await Patient.updateOne({ _id: patient._id }, { $set: { demoMemoriesSeeded: true } });
    patient.demoMemoriesSeeded = true;
    return;
  }

  const todayKey = clientDateKey ? formatDateKey(clientDateKey) : formatDateKey(new Date());
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const twoDaysAgoKey = shiftDateKey(todayKey, -2);
  const fourDaysAgoKey = shiftDateKey(todayKey, -4);

  const makeDateAt = (dateKey, hour, minute) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d, hour - 5, minute - 30, 0));
  };

  const isMeera = (patient.name || '').toLowerCase().includes('meera');

  const demoEntries = isMeera
    ? [
        {
          patientId: patient._id,
          entryType: 'voice',
          title: 'Morning Pine Walk & Call with Preeti',
          transcript: 'Today I woke up early in Shillong and went walking along the pine trail. In the evening, my daughter Preeti called me and we talked about making ginger tea.',
          transcriptionSource: 'browser_speech',
          language: 'en',
          mood: 'Peaceful',
          activities: ['Woke up', 'Walking', 'Phone / Family call', 'Tea / Meal'],
          tags: ['Walk', 'Family Call'],
          peopleMentioned: ['Preeti Baruah', 'Daughter'],
          placesMentioned: ['Shillong'],
          durationSeconds: 38,
          dateKey: yesterdayKey,
          recordedAt: makeDateAt(yesterdayKey, 9, 15),
          aiHighlight: 'Went walking along the Shillong pine trail and spoke with daughter Preeti.',
          aiSummary: 'Woke up early in Shillong, went for a morning walk, and spoke with daughter Preeti.',
          sharedWithFamily: true,
          sharedAt: new Date(),
          isDemoSeed: true
        },
        {
          patientId: patient._id,
          entryType: 'text',
          title: 'Silk Weaving Reflections',
          transcript: 'Showed Dr. Ananya my handwoven shawl pattern in the afternoon.',
          transcriptionSource: 'manual',
          language: 'en',
          mood: 'Joyful',
          activities: ['Family visit'],
          tags: ['Family'],
          peopleMentioned: ['Dr. Ananya Sharma'],
          placesMentioned: ['Shillong'],
          durationSeconds: 0,
          dateKey: twoDaysAgoKey,
          recordedAt: makeDateAt(twoDaysAgoKey, 16, 20),
          aiHighlight: 'Showed Dr. Ananya handwoven shawl patterns.',
          aiSummary: 'Shared handwoven shawl memories with Dr. Ananya.',
          sharedWithFamily: false,
          isDemoSeed: true
        }
      ]
    : [
        {
          patientId: patient._id,
          entryType: 'voice',
          title: 'Morning Walk & Evening Call',
          transcript: 'Today I woke up at six. I went walking with Ramesh. In the evening, my daughter called me.',
          transcriptionSource: 'browser_speech',
          language: 'en',
          mood: 'Peaceful',
          activities: ['Woke up', 'Walking', 'Phone / Family call'],
          tags: ['Walk', 'Family Call'],
          peopleMentioned: ['Ramesh', 'Daughter'],
          placesMentioned: ['Guwahati'],
          durationSeconds: 34,
          dateKey: yesterdayKey,
          recordedAt: makeDateAt(yesterdayKey, 19, 15),
          aiHighlight: 'Woke up at six, went walking with Ramesh, and received an evening call from daughter.',
          aiSummary: 'Woke up at six, went walking with Ramesh, and received a call from daughter in the evening.',
          sharedWithFamily: true,
          sharedAt: new Date(),
          isDemoSeed: true
        },
        {
          patientId: patient._id,
          entryType: 'voice',
          title: 'Doctor Visit & Market Day',
          transcript: 'Today I visited the doctor and bought vegetables with Ramesh from the local market.',
          transcriptionSource: 'browser_speech',
          language: 'en',
          mood: '',
          activities: ['Doctor / Health care', 'Bought vegetables / Market'],
          tags: ['Doctor Visit', 'Market'],
          peopleMentioned: ['Doctor', 'Ramesh'],
          placesMentioned: ['Market', 'Guwahati'],
          durationSeconds: 41,
          dateKey: twoDaysAgoKey,
          recordedAt: makeDateAt(twoDaysAgoKey, 11, 30),
          aiHighlight: 'Visited the doctor and bought vegetables with Ramesh.',
          aiSummary: 'Visited the doctor and bought vegetables with Ramesh at the market.',
          sharedWithFamily: true,
          sharedAt: new Date(),
          isDemoSeed: true
        },
        {
          patientId: patient._id,
          entryType: 'voice',
          title: 'Bihu Music & Umiam Lake Album',
          transcript: 'Grandson Arjun played Bihu Pepa music and we looked at our Umiam Lake family photographs together. I felt very happy and grateful.',
          transcriptionSource: 'browser_speech',
          language: 'en',
          mood: 'Joyful',
          activities: ['Music', 'Viewed family photos'],
          tags: ['Bihu & Culture', 'Family', 'Photos'],
          peopleMentioned: ['Arjun Sharma'],
          placesMentioned: ['Umiam Lake', 'Shillong'],
          durationSeconds: 48,
          dateKey: fourDaysAgoKey,
          recordedAt: makeDateAt(fourDaysAgoKey, 17, 45),
          aiHighlight: 'Listened to Arjun play Bihu Pepa music and viewed Umiam Lake photographs.',
          aiSummary: 'Enjoyed Bihu music with grandson Arjun and viewed Umiam Lake photos.',
          sharedWithFamily: false,
          isDemoSeed: true
        }
      ];

  try {
    await MemoryEntry.insertMany(demoEntries);
    await Patient.updateOne({ _id: patient._id }, { $set: { demoMemoriesSeeded: true } });
    patient.demoMemoriesSeeded = true;
    await generateDailySummaryForDate(patient, yesterdayKey, 'en', true);
    await generateDailySummaryForDate(patient, twoDaysAgoKey, 'en', true);
    await generateDailySummaryForDate(patient, fourDaysAgoKey, 'en', true);
  } catch (err) {
    console.warn('[MemoryService] Demo seed skipped:', err.message);
  }
}

/**
 * Transcribes base64 audio or video using Gemini multimodal when GEMINI_API_KEY is configured.
 */
async function transcribeMemoryMedia({ base64Data, mimeType = 'audio/webm', language = 'en', existingTranscript = '' }) {
  const cleanExisting = (existingTranscript || '').trim();
  const geminiConfigured = isGeminiConfigured();
  const mediaPart = extractInlineMediaPart(base64Data, mimeType || 'audio/webm', 16);

  if (!mediaPart.ok) {
    return {
      ok: false,
      transcript: cleanExisting,
      source: 'invalid_audio',
      geminiConfigured,
      receivedBytes: mediaPart.receivedBytes,
      mimeType: mediaPart.mimeType,
      message: mediaPart.message
    };
  }

  if (!base64Data && cleanExisting.length > 0) {
    return {
      ok: true,
      transcript: cleanExisting,
      source: 'browser_speech',
      geminiConfigured,
      receivedBytes: 0,
      mimeType: mediaPart.mimeType,
      message: 'Using browser speech-to-text transcript.'
    };
  }

  if (!geminiConfigured) {
    return {
      ok: Boolean(cleanExisting),
      transcript: cleanExisting,
      source: cleanExisting ? 'browser_speech' : 'unavailable',
      geminiConfigured: false,
      receivedBytes: mediaPart.receivedBytes,
      mimeType: mediaPart.mimeType,
      message: cleanExisting
        ? 'Server AI key (GEMINI_API_KEY) is not configured. Preserved your browser Speech-to-Text transcript.'
        : 'Server AI transcription requires GEMINI_API_KEY in backend/.env. Live browser Speech-to-Text or manual transcript editing remains available.'
    };
  }

  const langName = getLanguageDisplayName(language);
  const genResult = await generateWithGeminiFallback({
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: mediaPart.mimeType,
              data: mediaPart.base64
            }
          },
          {
            text: `Please listen carefully and produce an accurate verbatim transcription of the spoken words in this recording. Primary language hint: ${langName}.
STRICT SCRIPT RULE: Preserve the original spoken language and its native script verbatim (for example: transcribe Kannada speech in Kannada script ಕನ್ನಡ, Hindi in Devanagari, Assamese in Assamese script, Bengali in Bengali script, and English in English). Do NOT translate or transliterate into English or any other language.
Return ONLY the transcribed text with natural punctuation and no extra commentary.`
          }
        ]
      }
    ],
    config: {
      temperature: 0.1,
      maxOutputTokens: 600
    },
    minLength: 1
  });

  if (genResult.ok && genResult.text) {
    return {
      ok: true,
      transcript: genResult.text,
      source: 'gemini',
      model: genResult.model,
      geminiConfigured: true,
      receivedBytes: mediaPart.receivedBytes,
      mimeType: mediaPart.mimeType
    };
  }

  const errMsg = genResult.errorMessage || 'AI transcription provider could not process this audio right now.';
  return {
    ok: Boolean(cleanExisting),
    transcript: cleanExisting,
    source: cleanExisting ? 'browser_speech' : 'gemini_error',
    geminiConfigured: true,
    receivedBytes: mediaPart.receivedBytes,
    mimeType: mediaPart.mimeType,
    message: cleanExisting ? `${errMsg} Preserved your browser Speech-to-Text transcript.` : errMsg
  };
}

/**
 * Generates and persists a structured Daily Memory Summary for a given patient & dateKey.
 * Supports optional sharedOnly filter when generating a summary for family/caregivers.
 */
async function generateDailySummaryForDate(patient, dateKey, targetLanguage = 'en', forceRegenerate = false, { sharedOnly = false } = {}) {
  if (!patient || !patient._id) return null;
  const cleanDateKey = formatDateKey(dateKey);
  const normLang = normalizeLangCode(targetLanguage || patient.preferredLanguage || patient.language);

  if (!sharedOnly && !forceRegenerate) {
    const existing = await DailyMemorySummary.findOne({ patientId: patient._id, dateKey: cleanDateKey });
    if (existing && existing.language === normLang) {
      return existing;
    }
  }

  const entryQuery = { patientId: patient._id, dateKey: cleanDateKey };
  if (sharedOnly) entryQuery.sharedWithFamily = true;

  const entries = await MemoryEntry.find(entryQuery)
    .sort({ recordedAt: 1 })
    .lean();

  if (!entries || entries.length === 0) {
    if (!sharedOnly) {
      await DailyMemorySummary.deleteOne({ patientId: patient._id, dateKey: cleanDateKey });
    }
    return null;
  }

  const voiceCount = entries.filter(e => e.entryType === 'voice').length;
  const videoCount = entries.filter(e => e.entryType === 'video').length;

  let knownPeople = [];
  if (patient.primaryCaregiver) knownPeople.push(patient.primaryCaregiver);
  try {
    const photos = await MemoryBankPhoto.find({ patientId: patient._id }).select('taggedName').lean();
    photos.forEach(p => {
      if (p.taggedName) knownPeople.push(p.taggedName);
    });
  } catch (e) {}

  const combinedText = entries
    .map(e => `${e.transcript || e.title || ''}`)
    .join(' ')
    .trim();

  const extracted = extractEntitiesFromText(combinedText, knownPeople, patient.location || '');
  const peopleSet = new Set(extracted.people);
  const placesSet = new Set(extracted.places);
  entries.forEach(e => {
    (e.peopleMentioned || []).forEach(p => peopleSet.add(p));
    (e.placesMentioned || []).forEach(pl => placesSet.add(pl));
  });

  // Only surface mood if explicitly expressed in an entry
  const explicitMoods = entries
    .map(e => e.mood || detectExplicitMoodFromText(e.transcript))
    .filter(Boolean);
  const dominantMood = explicitMoods[0] || '';

  let summaryText = '';
  let highlights = [];
  let source = 'extractive_nlp';

  if (isGeminiConfigured()) {
    const langDisplay = getLanguageDisplayName(normLang);
    const entriesBlock = entries
      .map((e, idx) => {
        const timeStr = e.recordedAt
          ? new Date(e.recordedAt).toLocaleTimeString('en-IN', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' })
          : '';
        return `${idx + 1}. [${e.entryType.toUpperCase()} at ${timeStr} IST] Title: "${e.title}" | Explicit Mood: ${e.mood || 'Not specified'} | Transcript: "${e.transcript || 'No transcript provided.'}"`;
      })
      .join('\n');

    const prompt = `You are Saathi, a warm, empathetic memory companion for elderly dementia patient ${patient.name}.
Summarize the patient's recorded memories from ${cleanDateKey} in ${langDisplay}.
ONLY use facts present in the entries below. Never invent events, names, places, or moods.

Entries:
${entriesBlock}

Return strictly valid JSON with this exact schema:
{
  "summaryText": "2 to 3 warm, clear sentences summarizing what ${patient.name.split(' ')[0]} did and talked about on this day.",
  "highlights": ["concise bullet 1", "concise bullet 2", "concise bullet 3"],
  "peopleMentioned": ["Name1"],
  "placesMentioned": ["Place1"],
  "mood": "Only if explicitly expressed in the entries, otherwise empty string"
}`;

    const genResult = await generateWithGeminiFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        temperature: 0.25,
        maxOutputTokens: 450,
        responseMimeType: 'application/json'
      }
    });

    if (genResult.ok && genResult.text) {
      try {
        const parsed = JSON.parse(genResult.text.replace(/^```json\s*/i, '').replace(/```$/, '').trim());
        if (parsed && parsed.summaryText) {
          summaryText = parsed.summaryText.trim();
          if (Array.isArray(parsed.highlights) && parsed.highlights.length > 0) {
            highlights = parsed.highlights.slice(0, 5).map(String);
          }
          if (Array.isArray(parsed.peopleMentioned)) {
            parsed.peopleMentioned.forEach(p => p && peopleSet.add(String(p)));
          }
          if (Array.isArray(parsed.placesMentioned)) {
            parsed.placesMentioned.forEach(pl => pl && placesSet.add(String(pl)));
          }
          source = `gemini:${genResult.model}`;
        }
      } catch (err) {
        console.warn('[MemoryService] Gemini summary JSON parse error:', err.message);
      }
    }
  }

  // Genuine extractive NLP summary fallback
  if (!summaryText) {
    highlights = buildConciseHighlights(entries);
    const firstName = (patient.name || 'Friend').split(' ')[0];
    const joinedActions = highlights.map(h => h.charAt(0).toLowerCase() + h.slice(1)).join('; ');

    if (normLang === 'hi') {
      summaryText = `${firstName} जी के ${cleanDateKey} के प्रमुख बिंदु: ${joinedActions}।`;
    } else if (normLang === 'as') {
      summaryText = `${firstName} ডাঙৰীয়াৰ ${cleanDateKey} তাৰিখৰ মূল কথা: ${joinedActions}।`;
    } else if (normLang === 'kn') {
      summaryText = `${cleanDateKey} ರಂದು ${firstName} ಹಂಚಿಕೊಂಡ ಪ್ರಮುಖ ನೆನಪುಗಳು: ${joinedActions}.`;
    } else if (normLang === 'bn') {
      summaryText = `${cleanDateKey} তারিখে ${firstName}-এর মূল কথা: ${joinedActions}।`;
    } else {
      summaryText = `On ${formatHumanDateLabel(cleanDateKey)}, ${firstName} noted: ${joinedActions}.`;
    }
  }

  const summaryPayload = {
    summaryText,
    highlights,
    peopleMentioned: Array.from(peopleSet),
    placesMentioned: Array.from(placesSet),
    mood: dominantMood,
    entryCount: entries.length,
    voiceCount,
    videoCount,
    language: normLang,
    source,
    generatedAt: new Date()
  };

  if (sharedOnly) {
    return {
      patientId: patient._id,
      dateKey: cleanDateKey,
      ...summaryPayload
    };
  }

  const savedSummary = await DailyMemorySummary.findOneAndUpdate(
    { patientId: patient._id, dateKey: cleanDateKey },
    { $set: summaryPayload },
    { upsert: true, new: true }
  );

  return savedSummary;
}

function getTimeOfDayGreetingWord(lang) {
  const hour = getCurrentKolkataHour();
  if (lang === 'hi') {
    if (hour < 12) return 'शुभ प्रभात';
    if (hour < 17) return 'शुभ दोपहर';
    return 'शुभ संध्या';
  }
  if (lang === 'as') {
    if (hour < 12) return 'সুপ্ৰভাত';
    if (hour < 17) return 'শুভ অপৰাহ্ণ';
    return 'শুভ সন্ধিয়া';
  }
  if (lang === 'kn') {
    if (hour < 12) return 'ಶುಭೋದಯ';
    if (hour < 17) return 'ಶುಭ ಮಧ್ಯಾಹ್ನ';
    return 'ಶುಭ ಸಂಜೆ';
  }
  if (lang === 'bn') {
    if (hour < 12) return 'সুপ্রভাত';
    if (hour < 17) return 'শুভ অপরাহ্ণ';
    return 'শুভ সন্ধ্যা';
  }
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Builds "Yesterday's Memory Greeting" strictly from yesterday's actual MongoDB entries & summary.
 * Never repeats older days as yesterday; handles empty yesterday gracefully.
 */
async function getYesterdayMemoryGreeting(patient, { clientDateKey = null, lang = 'en' } = {}) {
  if (!patient || !patient._id) return null;

  await ensureDemoMemoriesSeeded(patient, clientDateKey);

  const normLang = normalizeLangCode(lang || patient.preferredLanguage || patient.language);
  const todayKey = clientDateKey ? formatDateKey(clientDateKey) : formatDateKey(new Date());
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const firstName = (patient.name || 'Friend').split(' ')[0];
  const salutation = getTimeOfDayGreetingWord(normLang);

  const yesterdayEntries = await MemoryEntry.find({ patientId: patient._id, dateKey: yesterdayKey })
    .sort({ recordedAt: 1 })
    .lean();

  let yesterdaySummary = null;
  if (yesterdayEntries.length > 0) {
    yesterdaySummary = await generateDailySummaryForDate(patient, yesterdayKey, normLang, false);
  }

  // Only used to provide context in metadata if yesterday has zero recordings
  const latestPastEntry = yesterdayEntries.length === 0
    ? await MemoryEntry.findOne({ patientId: patient._id, dateKey: { $lt: todayKey } })
        .sort({ dateKey: -1, recordedAt: -1 })
        .lean()
    : null;

  let greetingText = '';
  let greetingHeadline = '';

  if (yesterdayEntries.length > 0 && yesterdaySummary) {
    const highlightsList = (yesterdaySummary.highlights || []).filter(Boolean);
    const compactRecap = highlightsList.length > 0
      ? highlightsList
          .slice(0, 3)
          .map(h => h.charAt(0).toLowerCase() + h.slice(1))
          .join(', and ')
      : (yesterdayEntries[0]?.transcript || yesterdayEntries[0]?.title || '').slice(0, 140);

    if (normLang === 'hi') {
      greetingHeadline = 'कल की यादें';
      greetingText = `${salutation} ${firstName} जी! कल (${yesterdayKey}) की आपकी यादें: ${yesterdaySummary.summaryText} आज आपका दिन कैसा रहा?`;
    } else if (normLang === 'as') {
      greetingHeadline = 'কালিৰ স্মৃতি';
      greetingText = `${salutation} ${firstName} ডাঙৰীয়া! কালি (${yesterdayKey}) আপুনি কৈছিল: ${yesterdaySummary.summaryText} আজি আপোনাৰ দিনটো কেনে গ'ল?`;
    } else if (normLang === 'kn') {
      greetingHeadline = 'ನಿನ್ನೆಯ ನೆನಪುಗಳು';
      greetingText = `${salutation} ${firstName}! ನಿನ್ನೆ (${yesterdayKey}) ನೀವು ಹಂಚಿಕೊಂಡ ನೆನಪು: ${yesterdaySummary.summaryText} ಇಂದು ನಿಮ್ಮ ದಿನ ಹೇಗಿತ್ತು?`;
    } else if (normLang === 'bn') {
      greetingHeadline = 'গতকালের স্মৃতি';
      greetingText = `${salutation} ${firstName}! গতকাল (${yesterdayKey}) আপনি বলেছিলেন: ${yesterdaySummary.summaryText} আজ আপনার দিন কেমন কাটল?`;
    } else {
      greetingHeadline = "Yesterday's Story";
      greetingText = `${salutation}, ${firstName}! Yesterday, you noted: ${compactRecap}. How was your day today?`;
    }
  } else {
    if (normLang === 'hi') {
      greetingHeadline = 'आज की बात साझा करें';
      greetingText = `${salutation} ${firstName} जी! कल की कोई रिकॉर्डिंग अभी सहेजी नहीं गई है। क्या आप मुझे आज के बारे में बताना चाहेंगे?`;
    } else if (normLang === 'as') {
      greetingHeadline = 'আজিৰ কথা কওক';
      greetingText = `${salutation} ${firstName} ডাঙৰীয়া! কালিৰ কোনো ৰেকৰ্ডিং এতিয়ালৈকে সংৰক্ষিত হোৱা নাই। আজিৰ বিষয়ে মোক ক'ব নেকি?`;
    } else if (normLang === 'kn') {
      greetingHeadline = 'ಇಂದಿನ ದಿನದ ಬಗ್ಗೆ ಹೇಳಿ';
      greetingText = `${salutation} ${firstName}! ನಿನ್ನೆ (${yesterdayKey}) ಯಾವುದೇ ನೆನಪು ದಾಖಲಾಗಿಲ್ಲ. ಇಂದಿನ ನಿಮ್ಮ ದಿನದ ಬಗ್ಗೆ ನನಗೆ ಹೇಳಲು ಬಯಸುತ್ತೀರಾ?`;
    } else if (normLang === 'bn') {
      greetingHeadline = 'আজকের কথা বলুন';
      greetingText = `${salutation} ${firstName}! গতকাল (${yesterdayKey}) কোনো স্মৃতি সংরক্ষিত হয়নি। আজকের দিনটি কেমন কাটল বলতে চান?`;
    } else {
      greetingHeadline = "Tell Me About Today";
      greetingText = `${salutation}, ${firstName}! You didn't record a memory yesterday (${yesterdayKey}). Would you like to tell me about your day today?`;
    }
  }

  return {
    todayKey,
    yesterdayKey,
    hasYesterdayMemory: yesterdayEntries.length > 0,
    greetingHeadline,
    greetingText,
    yesterdaySummary,
    yesterdayEntries: yesterdayEntries.map(e => ({
      _id: e._id,
      entryType: e.entryType,
      title: e.title,
      transcript: e.transcript,
      mood: e.mood,
      activities: e.activities || [],
      peopleMentioned: e.peopleMentioned || [],
      placesMentioned: e.placesMentioned || [],
      mediaUrl: e.mediaUrl,
      durationSeconds: e.durationSeconds,
      recordedAt: e.recordedAt,
      dateKey: e.dateKey,
      sharedWithFamily: Boolean(e.sharedWithFamily)
    })),
    latestEntry: latestPastEntry ? {
      _id: latestPastEntry._id,
      entryType: latestPastEntry.entryType,
      title: latestPastEntry.title,
      transcript: latestPastEntry.transcript,
      dateKey: latestPastEntry.dateKey,
      mood: latestPastEntry.mood
    } : null
  };
}

/**
 * Parses temporal intent relative to todayKey in Asia/Kolkata.
 */
function parseTemporalTarget(qLower, todayKey) {
  if (/\b(yesterday|last night)\b/i.test(qLower) || qLower.includes('कल') || qLower.includes('কালি') || qLower.includes('ನಿನ್ನೆ')) {
    return { exactDateKey: shiftDateKey(todayKey, -1), label: 'yesterday' };
  }
  if (/\b(two days ago|2 days ago|day before yesterday)\b/i.test(qLower) || qLower.includes('ಮೊನ್ನೆ')) {
    return { exactDateKey: shiftDateKey(todayKey, -2), label: 'two days ago' };
  }
  const daysAgoMatch = qLower.match(/\b(\d+)\s+days?\s+ago\b/i);
  if (daysAgoMatch) {
    const n = Math.min(365, parseInt(daysAgoMatch[1], 10));
    return { exactDateKey: shiftDateKey(todayKey, -n), label: `${n} days ago` };
  }
  if (/\b(today|this morning|earlier today)\b/i.test(qLower) || qLower.includes('आज') || qLower.includes('আজি') || qLower.includes('ಇಂದು') || qLower.includes('ಇವತ್ತು')) {
    return { exactDateKey: todayKey, label: 'today' };
  }
  if (/\b(last month|past month)\b/i.test(qLower) || qLower.includes('ಕಳೆದ ತಿಂಗಳು')) {
    return { minDateKey: shiftDateKey(todayKey, -45), label: 'last month' };
  }
  if (/\b(recent|recently|last week|this week|past few days)\b/i.test(qLower) || qLower.includes('ಇತ್ತೀಚೆಗೆ')) {
    return { minDateKey: shiftDateKey(todayKey, -14), label: 'recently' };
  }
  return null;
}

/**
 * Conversational Memory Retrieval (Ask Saathi) over MemoryEntry & DailyMemorySummary.
 * Never fabricates memories; returns "I don't have that memory recorded yet. Would you like to tell me about it?" when unavailable.
 */
async function askSaathiMemories(patient, question, conversationHistory = [], { lang = null, clientDateKey = null, sharedOnly = false } = {}) {
  if (!patient || !patient._id) {
    return {
      reply: "I don't have that memory recorded yet. Would you like to tell me about it?",
      matchedMemories: [],
      matchedSummaries: [],
      retrievalCount: 0,
      source: 'no_patient'
    };
  }

  await ensureDemoMemoriesSeeded(patient, clientDateKey);

  const q = (question || '').trim();
  const qLower = q.toLowerCase();
  const hasKannadaScript = /[\u0C80-\u0CFF]/.test(q);
  const targetLang = hasKannadaScript
    ? 'kn'
    : normalizeLangCode(lang || patient.preferredLanguage || patient.language);
  const langDisplay = getLanguageDisplayName(targetLang);
  const todayKey = clientDateKey ? formatDateKey(clientDateKey) : formatDateKey(new Date());

  const entryFilter = { patientId: patient._id };
  if (sharedOnly) entryFilter.sharedWithFamily = true;

  const [entries, summaries] = await Promise.all([
    MemoryEntry.find(entryFilter).sort({ dateKey: -1, recordedAt: -1 }).limit(150).lean(),
    sharedOnly
      ? Promise.resolve([])
      : DailyMemorySummary.find({ patientId: patient._id }).sort({ dateKey: -1 }).limit(45).lean()
  ]);

  const stopWords = new Set([
    'what', 'did', 'when', 'where', 'who', 'whom', 'which', 'how', 'the', 'and',
    'for', 'with', 'that', 'this', 'about', 'from', 'have', 'has', 'had', 'was',
    'were', 'are', 'you', 'your', 'my', 'me', 'tell', 'remember', 'saathi',
    'please', 'can', 'could', 'would', 'into', 'talk', 'say', 'said', 'mention',
    'mentioned', 'done', 'doing', 'do', 'go', 'went', 'yesterday', 'today',
    'two', 'days', 'ago', 'recently', 'recent', 'last', 'week', 'month',
    'to', 'in', 'on', 'at', 'by', 'of', 'or', 'is', 'it', 'as', 'an', 'am',
    'we', 'he', 'she', 'they', 'them', 'their', 'there', 'here', 'will', 'been',
    'not', 'yes', 'no', 'if', 'so', 'up', 'out', 'all', 'any',
    'ನಾನು', 'ನನ್ನ', 'ನೀವು', 'ಇಂದು', 'ಇವತ್ತು', 'ನಿನ್ನೆ', 'ಮೊನ್ನೆ', 'ಯಾರು', 'ಯಾರ',
    'ಏನು', 'ಎಲ್ಲಿ', 'ಯಾವಾಗ', 'ಹೇಗೆ', 'ಬಗ್ಗೆ', 'ಹೇಳಿ', 'ಜೊತೆ', 'ಮತ್ತು', 'ನನಗೆ', 'ಇದೆ'
  ]);

  // Preserve combining marks (\p{M}) so Kannada/Devanagari/Bengali/Assamese vowel signs and halants are not stripped!
  const queryTokens = qLower
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(w => {
      if (stopWords.has(w)) return false;
      const isAscii = /^[a-z0-9]+$/i.test(w);
      return isAscii ? w.length >= 3 : w.length >= 2;
    });

  const matchesToken = (searchableText, tok) => {
    const root = tok.replace(/(ing|ed|es|s)$/i, '');
    const isAscii = /^[a-z0-9]+$/i.test(tok);
    if (!isAscii) {
      if (searchableText.includes(tok) || (root.length >= 3 && searchableText.includes(root))) {
        return true;
      }
      // Handle agglutinative Indic case suffixes (e.g. ಉದ್ಯಾನವನದಲ್ಲಿ vs ಉದ್ಯಾನವನ)
      if (tok.length >= 5) {
        const prefixStem = tok.slice(0, tok.length - 2);
        if (prefixStem.length >= 3 && searchableText.includes(prefixStem)) return true;
      }
      return false;
    }
    const escapedTok = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tokRegex = new RegExp(`\\b${escapedTok}`, 'i');
    if (tokRegex.test(searchableText)) return true;
    if (root.length >= 3) {
      const escapedRoot = root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escapedRoot}`, 'i').test(searchableText);
    }
    return false;
  };

  const temporalTarget = parseTemporalTarget(qLower, todayKey);
  const wantsSummaryOverview = /\b(summary|summarize|summaries|all memories|timeline)\b/i.test(qLower);

  // Filter & score entries strictly
  const scoredEntries = [];
  for (const entry of entries) {
    const searchable = [
      entry.title,
      entry.transcript,
      entry.aiSummary,
      entry.mood,
      ...(entry.activities || []),
      ...(entry.peopleMentioned || []),
      ...(entry.placesMentioned || []),
      ...(entry.tags || [])
    ].join(' ').toLowerCase();

    // If user asked about a specific exact date ("yesterday", "two days ago", "today")
    if (temporalTarget?.exactDateKey) {
      if (entry.dateKey !== temporalTarget.exactDateKey) continue;
    } else if (temporalTarget?.minDateKey) {
      if (entry.dateKey < temporalTarget.minDateKey) continue;
    }

    let tokenHits = 0;
    for (const tok of queryTokens) {
      if (matchesToken(searchable, tok)) {
        tokenHits += 1;
      }
    }

    // Must match at least one content token if content tokens exist (unless purely asking "What did I do yesterday / two days ago?")
    const isPureTemporalQuery = queryTokens.length === 0 && Boolean(temporalTarget);
    if (isPureTemporalQuery || wantsSummaryOverview || tokenHits > 0) {
      let score = tokenHits * 5;
      if (temporalTarget?.exactDateKey && entry.dateKey === temporalTarget.exactDateKey) score += 10;
      if (temporalTarget?.minDateKey && entry.dateKey >= temporalTarget.minDateKey) score += 3;
      scoredEntries.push({ entry, score, tokenHits });
    }
  }

  scoredEntries.sort((a, b) => b.score - a.score || b.entry.dateKey.localeCompare(a.entry.dateKey));
  const matchedEntries = scoredEntries.slice(0, 6).map(x => x.entry);

  // Match summaries on exact date or keyword hits
  const matchedSummaries = summaries.filter(sum => {
    if (temporalTarget?.exactDateKey) return sum.dateKey === temporalTarget.exactDateKey;
    if (temporalTarget?.minDateKey && sum.dateKey < temporalTarget.minDateKey) return false;
    if (wantsSummaryOverview) return true;
    const sumSearch = [sum.summaryText, ...(sum.highlights || []), ...(sum.peopleMentioned || [])].join(' ').toLowerCase();
    return queryTokens.some(tok => matchesToken(sumSearch, tok));
  }).slice(0, 4);

  const notFoundReply = targetLang === 'hi'
    ? 'मेरे पास अभी यह याद सहेजी हुई नहीं है। क्या आप मुझे इसके बारे में बताना चाहेंगे?'
    : targetLang === 'as'
      ? 'মোৰ ওচৰত এই স্মৃতিটো এতিয়ালৈকে সংৰক্ষিত হোৱা নাই। আপুনি এই বিষয়ে মোক ক\'ব নেকি?'
      : targetLang === 'kn'
        ? 'ನನ್ನ ಬಳಿ ಇನ್ನೂ ಆ ನೆನಪು ದಾಖಲಾಗಿಲ್ಲ. ಅದರ ಬಗ್ಗೆ ನೀವು ನನಗೆ ಹೇಳಲು ಬಯಸುತ್ತೀರಾ?'
        : targetLang === 'bn'
          ? 'আমার কাছে এখনো এই স্মৃতিটি সংরক্ষিত নেই। আপনি কি এ বিষয়ে আমাকে বলতে চান?'
          : "I don't have that memory recorded yet. Would you like to tell me about it?";

  // Strict zero-fabrication guard: if nothing matched, never invent or substitute unrelated memories
  if (matchedEntries.length === 0 && matchedSummaries.length === 0) {
    return {
      reply: notFoundReply,
      matchedMemories: [],
      matchedSummaries: [],
      retrievalCount: 0,
      source: 'no_match'
    };
  }

  let replyText = '';
  let source = 'retrieval_grounded';

  if (isGeminiConfigured()) {
    const memoryContext = matchedEntries.map((m, idx) => {
      const label = formatHumanDateLabel(m.dateKey, todayKey);
      return `${idx + 1}. [${label} | ${m.dateKey} | ${m.entryType.toUpperCase()}] "${m.title}": ${m.transcript || m.aiHighlight || ''}`;
    }).join('\n');

    const summaryContext = matchedSummaries.map((s, idx) =>
      `${idx + 1}. [${formatHumanDateLabel(s.dateKey, todayKey)} | ${s.dateKey}]: ${s.summaryText}`
    ).join('\n');

    const systemInstruction = `You are Saathi, the warm personal memory assistant for ${patient.name}.
STRICT LANGUAGE RULE: Reply strictly and naturally in ${langDisplay} using its native script (e.g. ಕನ್ನಡ for Kannada, বাংলা for Bengali, অসমীয়া for Assamese, हिन्दी for Hindi, English for English). Do NOT switch to English or Hindi unless ${langDisplay} is English or Hindi. Keep replies to 1-3 clear, gentle sentences.
ONLY use facts from the retrieved memories below. Always mention the date or relative day (e.g., Yesterday, Two days ago, or YYYY-MM-DD).
If the retrieved memories do NOT contain the answer to the user's question, respond strictly with: "${notFoundReply}"

RETRIEVED PERSONAL MEMORIES:
${memoryContext || 'None'}

RETRIEVED DAILY SUMMARIES:
${summaryContext || 'None'}`;

    const contents = [];
    if (Array.isArray(conversationHistory)) {
      for (const h of conversationHistory.slice(-4)) {
        const text = h?.content || h?.text || '';
        if (text) {
          contents.push({
            role: (h.role === 'user' || h.sender === 'user') ? 'user' : 'model',
            parts: [{ text }]
          });
        }
      }
    }
    contents.push({ role: 'user', parts: [{ text: q }] });

    const genResult = await generateWithGeminiFallback({
      contents,
      config: {
        systemInstruction,
        temperature: 0.25,
        maxOutputTokens: 320
      },
      minLength: 4
    });

    if (genResult.ok && genResult.text) {
      replyText = genResult.text;
      source = `gemini:${genResult.model}`;
    }
  }

  // Deterministic retrieval-grounded reply (when Gemini key is absent or unavailable)
  if (!replyText) {
    if (temporalTarget?.exactDateKey) {
      const targetEntries = matchedEntries.filter(m => m.dateKey === temporalTarget.exactDateKey);
      const targetSum = matchedSummaries.find(s => s.dateKey === temporalTarget.exactDateKey);
      const dateLbl = formatHumanDateLabel(temporalTarget.exactDateKey, todayKey);
      if (targetSum) {
        replyText = `${dateLbl} (${temporalTarget.exactDateKey}): ${targetSum.summaryText}`;
      } else if (targetEntries.length > 0) {
        const texts = targetEntries.map(e => `"${e.transcript || e.title}"`).join('; ');
        replyText = targetLang === 'kn'
          ? `${dateLbl} (${temporalTarget.exactDateKey}) ರಂದು ನೀವು ಹೀಗೆ ದಾಖಲಿಸಿದ್ದೀರಿ: ${texts}.`
          : `On ${dateLbl} (${temporalTarget.exactDateKey}), you recorded: ${texts}.`;
      } else {
        replyText = notFoundReply;
      }
    } else if (matchedEntries.length === 1) {
      const m = matchedEntries[0];
      const dateLbl = formatHumanDateLabel(m.dateKey, todayKey);
      replyText = targetLang === 'kn'
        ? `${dateLbl} (${m.dateKey}) ರಂದು "${m.title}" ನಲ್ಲಿ ನೀವು ಹೀಗೆ ದಾಖಲಿಸಿದ್ದೀರಿ: "${m.transcript || m.aiHighlight}".`
        : `On ${dateLbl} (${m.dateKey}), you recorded in "${m.title}": "${m.transcript || m.aiHighlight}".`;
    } else {
      const lines = matchedEntries.slice(0, 3).map(m => {
        const dateLbl = formatHumanDateLabel(m.dateKey, todayKey);
        return `${dateLbl} (${m.dateKey}): "${(m.transcript || m.title).slice(0, 120)}"`;
      });
      replyText = targetLang === 'kn'
        ? `ನಿಮ್ಮ ಸ್ಮೃತಿ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಸಿಕ್ಕ ನೆನಪುಗಳು — ${lines.join(' • ')}.`
        : `Here is what I found in your Memory Bank — ${lines.join(' • ')}.`;
    }
  }

  return {
    reply: replyText,
    matchedMemories: matchedEntries.map(m => ({
      _id: m._id,
      entryType: m.entryType,
      title: m.title,
      transcript: m.transcript,
      aiSummary: m.aiSummary || '',
      mood: m.mood || '',
      activities: m.activities || [],
      dateKey: m.dateKey,
      dateLabel: formatHumanDateLabel(m.dateKey, todayKey),
      recordedAt: m.recordedAt,
      mediaUrl: m.mediaUrl,
      peopleMentioned: m.peopleMentioned || [],
      placesMentioned: m.placesMentioned || [],
      sharedWithFamily: Boolean(m.sharedWithFamily)
    })),
    matchedSummaries: matchedSummaries.map(s => ({
      _id: s._id,
      dateKey: s.dateKey,
      dateLabel: formatHumanDateLabel(s.dateKey, todayKey),
      summaryText: s.summaryText,
      mood: s.mood || '',
      highlights: s.highlights || []
    })),
    retrievalCount: matchedEntries.length,
    source
  };
}

module.exports = {
  TIMEZONE,
  formatDateKey,
  shiftDateKey,
  getYesterdayDateKey,
  formatHumanDateLabel,
  normalizeLangCode,
  detectExplicitMoodFromText,
  extractEntitiesFromText,
  buildConciseHighlights,
  resolvePatientDoc,
  ensureDemoMemoriesSeeded,
  transcribeMemoryMedia,
  generateDailySummaryForDate,
  getYesterdayMemoryGreeting,
  askSaathiMemories
};
