const DailyMemorySummary = require('../models/DailyMemorySummary');
const Memory = require('../models/Memory');
const Conversation = require('../models/Conversation');
const MemoryEntry = require('../models/MemoryEntry');
const Person = require('../models/Person');
const { isGeminiConfigured, generateWithGeminiFallback } = require('./geminiService');
const {
  formatDateKey,
  shiftDateKey,
  formatHumanDateLabel,
  normalizeLangCode,
  detectExplicitMoodFromText
} = require('./memoryService');

/**
 * Generates or retrieves a structured Daily Memory Gist combining Conversations,
 * Structured Memories, and legacy MemoryEntries for a specific dateKey.
 * Never fabricates conversations or events.
 */
async function buildDailyMemoryGist(
  patient,
  dateKey,
  { language = 'en', forceRegenerate = false, sharedOnly = false } = {}
) {
  if (!patient || !patient._id) return null;
  const userId = patient._id;
  const cleanDateKey = formatDateKey(dateKey || new Date());
  const normLang = normalizeLangCode(language || patient.preferredLanguage || patient.language || 'en');

  if (!sharedOnly && !forceRegenerate) {
    const cached = await DailyMemorySummary.findOne({ patientId: userId, dateKey: cleanDateKey }).lean();
    if (cached && cached.language === normLang) {
      return cached;
    }
  }

  const sharedFilter = sharedOnly ? { sharedWithFamily: true } : {};

  const [memories, conversations, entries] = await Promise.all([
    Memory.find({ userId, dateKey: cleanDateKey, ...sharedFilter }).sort({ createdAt: 1 }).lean(),
    Conversation.find({ userId, dateKey: cleanDateKey, ...sharedFilter }).sort({ recordedAt: 1 }).lean(),
    MemoryEntry.find({ patientId: userId, dateKey: cleanDateKey, ...sharedFilter }).sort({ recordedAt: 1 }).lean()
  ]);

  if (memories.length === 0 && conversations.length === 0 && entries.length === 0) {
    if (!sharedOnly) {
      await DailyMemorySummary.deleteOne({ patientId: userId, dateKey: cleanDateKey });
    }
    return null;
  }

  const peopleSet = new Set();
  const personIdSet = new Set();
  const placesSet = new Set();
  const events = [];
  const plans = [];
  const reminders = [];
  const highlights = [];
  let emotionalContext = '';

  for (const m of memories) {
    if (m.personName) peopleSet.add(m.personName);
    if (m.personId) personIdSet.add(String(m.personId));
    (m.locations || []).forEach(l => placesSet.add(l));
    if (m.category === 'important_life_events') events.push(m.content);
    if (m.category === 'future_plans') plans.push(m.content);
    if (m.category === 'medical_appointments_and_reminders' || m.category === 'promises_and_commitments') {
      reminders.push(m.content);
    }
    highlights.push(m.content);
    if (!emotionalContext) {
      emotionalContext = detectExplicitMoodFromText(m.content);
    }
  }

  for (const c of conversations) {
    if (c.personName) peopleSet.add(c.personName);
    if (c.personId) personIdSet.add(String(c.personId));
    if (c.mood && !emotionalContext) emotionalContext = c.mood;
    if (c.transcript && highlights.length < 5) {
      highlights.push(c.transcript.slice(0, 140));
    }
  }

  for (const e of entries) {
    (e.peopleMentioned || []).forEach(p => peopleSet.add(p));
    (e.placesMentioned || []).forEach(pl => placesSet.add(pl));
    if (e.mood && !emotionalContext) emotionalContext = e.mood;
    if (e.aiHighlight) highlights.push(e.aiHighlight);
    else if (e.transcript) highlights.push(e.transcript.slice(0, 140));
  }

  const peopleIds = Array.from(personIdSet);
  if (peopleIds.length > 0) {
    const personDocs = await Person.find({ userId, _id: { $in: peopleIds } }).select('name relationship').lean();
    personDocs.forEach(p => peopleSet.add(p.name));
  }

  const peopleList = Array.from(peopleSet);
  const placesList = Array.from(placesSet);
  const uniqueHighlights = Array.from(new Set(highlights)).slice(0, 6);

  let summaryText = '';
  let source = 'extractive_nlp';

  if (isGeminiConfigured()) {
    const memLines = memories.map(m => `- [${m.category}] ${m.content}`).join('\n');
    const convLines = conversations.map(c => `- [Conversation${c.personName ? ` with ${c.personName}` : ''}] ${c.transcript || c.aiSummary}`).join('\n');
    const entryLines = entries.map(e => `- [${e.entryType}] ${e.transcript || e.title}`).join('\n');

    const prompt = `Create a gentle, accurate daily memory gist in ${normLang === 'kn' ? 'Kannada (ಕನ್ನಡ)' : 'English'} (2-3 sentences max) for ${patient.name} on ${cleanDateKey}.
ONLY use facts listed below. Do NOT invent events, people, or emotions not listed.
Records:
${[memLines, convLines, entryLines].filter(Boolean).join('\n')}`;

    const gen = await generateWithGeminiFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { temperature: 0.2, maxOutputTokens: 250 },
      minLength: 8
    });

    if (gen.ok && gen.text) {
      summaryText = gen.text;
      source = 'gemini';
    }
  }

  if (!summaryText) {
    const parts = [];
    if (peopleList.length > 0) {
      parts.push(`You spoke about or interacted with ${peopleList.join(', ')}.`);
    }
    if (uniqueHighlights.length > 0) {
      parts.push(uniqueHighlights.slice(0, 2).join(' '));
    }
    if (plans.length > 0) {
      parts.push(`Upcoming: ${plans[0]}`);
    }
    summaryText = parts.join(' ').trim() || 'Recorded personal memories saved.';
  }

  const voiceCount =
    conversations.filter(c => c.mediaType === 'audio').length +
    entries.filter(e => e.entryType === 'voice').length;
  const videoCount =
    conversations.filter(c => c.mediaType === 'video').length +
    entries.filter(e => e.entryType === 'video').length;

  const docPayload = {
    patientId: userId,
    dateKey: cleanDateKey,
    summaryText,
    highlights: uniqueHighlights,
    peopleMentioned: peopleList,
    personIds: peopleIds,
    placesMentioned: placesList,
    importantEvents: Array.from(new Set(events)),
    upcomingPlans: Array.from(new Set(plans)),
    importantReminders: Array.from(new Set(reminders)),
    emotionalContext,
    mood: emotionalContext,
    entryCount: memories.length + entries.length,
    conversationCount: conversations.length,
    voiceCount,
    videoCount,
    language: normLang,
    source,
    generatedAt: new Date()
  };

  if (sharedOnly) {
    return docPayload;
  }

  const saved = await DailyMemorySummary.findOneAndUpdate(
    { patientId: userId, dateKey: cleanDateKey },
    { $set: docPayload },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return saved;
}

async function getDailyAndWeeklyOverview(patient, { clientDateKey = null, language = 'en', sharedOnly = false } = {}) {
  const userId = patient._id;
  const todayKey = formatDateKey(clientDateKey || new Date());
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const weekStartKey = shiftDateKey(todayKey, -6);

  // Refresh today and yesterday summaries if records exist
  const [todaySummary, yesterdaySummary] = await Promise.all([
    buildDailyMemoryGist(patient, todayKey, { language, forceRegenerate: true, sharedOnly }),
    buildDailyMemoryGist(patient, yesterdayKey, { language, forceRegenerate: true, sharedOnly })
  ]);

  const sharedFilter = sharedOnly ? { sharedWithFamily: true } : {};
  const weekMemories = await Memory.find({
    userId,
    dateKey: { $gte: weekStartKey, $lte: todayKey },
    ...sharedFilter
  }).sort({ dateKey: -1, createdAt: -1 }).lean();

  const weekConvs = await Conversation.find({
    userId,
    dateKey: { $gte: weekStartKey, $lte: todayKey },
    ...sharedFilter
  }).sort({ dateKey: -1, recordedAt: -1 }).lean();

  const summaries = sharedOnly
    ? [todaySummary, yesterdaySummary].filter(Boolean)
    : await DailyMemorySummary.find({ patientId: userId }).sort({ dateKey: -1 }).limit(30).lean();

  const weeklyPeople = new Set();
  const weeklyPlans = [];
  const weeklyHighlights = [];

  for (const m of weekMemories) {
    if (m.personName) weeklyPeople.add(m.personName);
    if (m.category === 'future_plans') weeklyPlans.push(m.content);
    weeklyHighlights.push({
      id: m._id,
      dateKey: m.dateKey,
      dateLabel: formatHumanDateLabel(m.dateKey, todayKey),
      category: m.category,
      content: m.content,
      personName: m.personName || ''
    });
  }

  return {
    todayKey,
    yesterdayKey,
    todaySummary,
    yesterdaySummary,
    weeklyOverview: {
      startDateKey: weekStartKey,
      endDateKey: todayKey,
      memoryCount: weekMemories.length,
      conversationCount: weekConvs.length,
      peopleEncountered: Array.from(weeklyPeople),
      upcomingPlans: Array.from(new Set(weeklyPlans)),
      highlights: weeklyHighlights.slice(0, 12)
    },
    summaries: summaries.map(s => ({
      ...s,
      dateLabel: formatHumanDateLabel(s.dateKey, todayKey)
    }))
  };
}

module.exports = {
  buildDailyMemoryGist,
  getDailyAndWeeklyOverview
};
