const Person = require('../models/Person');
const Memory = require('../models/Memory');
const Conversation = require('../models/Conversation');
const MemoryEntry = require('../models/MemoryEntry');
const DailyMemorySummary = require('../models/DailyMemorySummary');
const { isGeminiConfigured, generateWithGeminiFallback } = require('./geminiService');
const { computeSemanticEmbedding, cosineSimilarity } = require('./memoryExtractionService');
const { buildNaturalPersonReminder } = require('./personIdentificationService');
const { formatDateKey, shiftDateKey, formatHumanDateLabel, normalizeLangCode } = require('./memoryService');

function parseTemporalIntent(queryLower, todayKey) {
  if (/\b(yesterday|last night)\b/i.test(queryLower) || queryLower.includes('ನಿನ್ನೆ') || queryLower.includes('कल') || queryLower.includes('কালি')) {
    return { exactDateKey: shiftDateKey(todayKey, -1), label: 'yesterday' };
  }
  if (/\b(two days ago|2 days ago|day before yesterday)\b/i.test(queryLower) || queryLower.includes('ಮೊನ್ನೆ')) {
    return { exactDateKey: shiftDateKey(todayKey, -2), label: 'two days ago' };
  }
  const daysAgoMatch = queryLower.match(/\b(\d+)\s+days?\s+ago\b/i);
  if (daysAgoMatch) {
    const n = Math.min(365, parseInt(daysAgoMatch[1], 10));
    return { exactDateKey: shiftDateKey(todayKey, -n), label: `${n} days ago` };
  }
  if (/\b(today|this morning|earlier today)\b/i.test(queryLower) || queryLower.includes('ಇಂದು') || queryLower.includes('ಇವತ್ತು')) {
    return { exactDateKey: todayKey, label: 'today' };
  }
  if (/\b(last week|this week|past week|past few days|recently)\b/i.test(queryLower) || queryLower.includes('ಕಳೆದ ವಾರ') || queryLower.includes('ಇತ್ತೀಚೆಗೆ')) {
    return { minDateKey: shiftDateKey(todayKey, -7), label: 'last week' };
  }
  if (/\b(last month|past month)\b/i.test(queryLower) || queryLower.includes('ಕಳೆದ ತಿಂಗಳು')) {
    return { minDateKey: shiftDateKey(todayKey, -31), label: 'last month' };
  }
  return null;
}

function inferCategoryIntent(queryLower) {
  const intents = [];
  if (/\b(promise|promised|commitment|commitments|committed|supposed to)\b/i.test(queryLower) || queryLower.includes('ಭರವಸೆ')) {
    intents.push('promises_and_commitments');
  }
  if (/\b(visit|visiting|plan|plans|upcoming|event|events|next)\b/i.test(queryLower) || queryLower.includes('ಭೇಟಿ') || queryLower.includes('ಕಾರ್ಯಕ್ರಮ')) {
    intents.push('future_plans', 'important_life_events');
  }
  if (/\b(doctor|appointment|medicine|tablet|clinic|hospital|pill|checkup)\b/i.test(queryLower) || queryLower.includes('ಔಷಧಿ') || queryLower.includes('ವೈದ್ಯ')) {
    intents.push('medical_appointments_and_reminders');
  }
  if (/\b(friend|old friend|neighbor|acquaintance)\b/i.test(queryLower) || queryLower.includes('ಸ್ನೇಹಿತ')) {
    intents.push('friends_and_acquaintances');
  }
  if (/\b(like|likes|love|loves|prefer|favorite|favourite)\b/i.test(queryLower) || queryLower.includes('ಇಷ್ಟ')) {
    intents.push('personal_preferences');
  }
  return intents;
}

const QUERY_STOP_WORDS = new Set([
  'what', 'did', 'when', 'where', 'who', 'whom', 'which', 'how', 'the', 'and',
  'for', 'with', 'that', 'this', 'about', 'from', 'have', 'has', 'had', 'was',
  'were', 'are', 'you', 'your', 'my', 'me', 'tell', 'remember', 'saathi',
  'please', 'can', 'could', 'would', 'person', 'wanted', 'name', 'old',
  'today', 'yesterday', 'last', 'week', 'next', 'time', 'do', 'to', 'in',
  'on', 'at', 'of', 'is', 'it', 'be', 'by', 'or', 'an', 'a', 'i'
]);

function extractQueryTokens(query = '') {
  return String(query || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(w => {
      if (QUERY_STOP_WORDS.has(w)) return false;
      const isAscii = /^[a-z0-9]+$/i.test(w);
      return isAscii ? w.length >= 2 : w.length >= 2;
    });
}

/**
 * Intelligent hybrid memory retrieval scoped strictly to userId.
 * Supports: exact keyword, semantic embedding cosine similarity, person-based,
 * date-based, event/category-based, and conversation-based search.
 */
async function retrieveRelevantMemories({
  userId,
  query = '',
  personId = null,
  category = null,
  dateKey = null,
  fromDateKey = null,
  toDateKey = null,
  sharedOnly = false,
  limit = 10,
  todayDateKey = null
}) {
  if (!userId) {
    return {
      matchedMemories: [],
      matchedPersons: [],
      matchedConversations: [],
      matchedSummaries: [],
      matchedEntries: [],
      retrievalCount: 0
    };
  }

  const todayKey = formatDateKey(todayDateKey || new Date());
  const q = String(query || '').trim();
  const qLower = q.toLowerCase();
  const temporal = dateKey
    ? { exactDateKey: formatDateKey(dateKey), label: dateKey }
    : parseTemporalIntent(qLower, todayKey);
  const categoryIntents = category ? [category] : inferCategoryIntent(qLower);
  const tokens = extractQueryTokens(q);
  const queryVec = q ? computeSemanticEmbedding(q) : [];

  // 1. Identify matching Person profiles for this user only
  const userPersons = await Person.find({ userId }).lean();
  const matchedPersons = [];
  for (const p of userPersons) {
    if (personId && String(p._id) === String(personId)) {
      matchedPersons.push(p);
      continue;
    }
    const pName = (p.name || '').toLowerCase();
    const pRel = (p.relationship || '').toLowerCase();
    const pAliases = (p.aliases || []).map(a => a.toLowerCase());
    const hitsName = pName && (qLower.includes(pName) || tokens.some(t => pName.includes(t) && t.length >= 3));
    const hitsAlias = pAliases.some(a => a && qLower.includes(a));
    const hitsRel = pRel && pRel.length >= 3 && new RegExp(`\\b${pRel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(qLower);
    if (hitsName || hitsAlias || hitsRel) {
      matchedPersons.push(p);
    }
  }
  const matchedPersonIdSet = new Set(matchedPersons.map(p => String(p._id)));

  // 2. Fetch candidate memories for THIS user only (respecting sharedOnly)
  const memFilter = { userId };
  if (sharedOnly) memFilter.sharedWithFamily = true;
  if (category) memFilter.category = category;
  if (fromDateKey || toDateKey) {
    memFilter.dateKey = {};
    if (fromDateKey) memFilter.dateKey.$gte = formatDateKey(fromDateKey);
    if (toDateKey) memFilter.dateKey.$lte = formatDateKey(toDateKey);
  }

  const candidateMemories = await Memory.find(memFilter)
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const scoredMemories = [];
  for (const m of candidateMemories) {
    let score = 0;
    const textHay = `${m.content || ''} ${m.personName || ''} ${(m.tags || []).join(' ')} ${(m.locations || []).join(' ')}`.toLowerCase();

    // Exact person match
    if (m.personId && matchedPersonIdSet.has(String(m.personId))) {
      score += 8;
    }
    for (const p of matchedPersons) {
      if (p.name && textHay.includes(p.name.toLowerCase())) {
        score += 5;
      }
    }

    // Temporal match
    if (temporal?.exactDateKey) {
      if (m.dateKey === temporal.exactDateKey) score += 8;
      else if (tokens.length === 0 && matchedPersons.length === 0) continue;
    } else if (temporal?.minDateKey) {
      if (m.dateKey >= temporal.minDateKey) score += 4;
    }

    // Category / event intent match
    if (categoryIntents.includes(m.category)) {
      score += 5;
    }

    // Exact keyword & stem match
    let tokenHits = 0;
    for (const tok of tokens) {
      const stem = tok.replace(/(ing|ed|es|s)$/i, '');
      if (textHay.includes(tok) || (stem.length >= 3 && textHay.includes(stem))) {
        tokenHits++;
        score += 4;
      }
    }

    // Semantic embedding similarity
    let semanticSim = 0;
    if (queryVec.length > 0 && Array.isArray(m.embedding) && m.embedding.length > 0) {
      semanticSim = cosineSimilarity(queryVec, m.embedding);
      if (semanticSim >= 0.25) {
        score += semanticSim * 6;
      }
    }

    // Filter out irrelevant items when searching a specific query
    const hasFilterCriteria = Boolean(q || personId || category || dateKey || fromDateKey || toDateKey);
    if (hasFilterCriteria && score < 2.2) {
      continue;
    }

    scoredMemories.push({
      ...m,
      retrievalScore: Number(score.toFixed(3)),
      semanticSimilarity: Number(semanticSim.toFixed(3)),
      dateLabel: formatHumanDateLabel(m.dateKey, todayKey)
    });
  }

  scoredMemories.sort((a, b) => {
    if (b.retrievalScore !== a.retrievalScore) return b.retrievalScore - a.retrievalScore;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
  const topMemories = scoredMemories.slice(0, limit);

  // 3. Conversations search (scoped strictly to userId)
  const convFilter = { userId };
  if (sharedOnly) convFilter.sharedWithFamily = true;
  if (temporal?.exactDateKey) convFilter.dateKey = temporal.exactDateKey;
  if (temporal?.minDateKey) convFilter.dateKey = { $gte: temporal.minDateKey };

  const rawConvs = await Conversation.find(convFilter).sort({ recordedAt: -1 }).limit(50).lean();
  const matchedConversations = rawConvs
    .filter(c => {
      if (personId && String(c.personId) === String(personId)) return true;
      if (c.personId && matchedPersonIdSet.has(String(c.personId))) return true;
      if (temporal && !tokens.length && !categoryIntents.length) return true;
      const hay = `${c.title || ''} ${c.personName || ''} ${c.transcript || ''} ${c.aiSummary || ''}`.toLowerCase();
      return tokens.some(t => hay.includes(t));
    })
    .slice(0, 5)
    .map(c => ({
      ...c,
      dateLabel: formatHumanDateLabel(c.dateKey, todayKey)
    }));

  // 4. Daily summaries + legacy MemoryEntry matches (for backward compatibility)
  const sumFilter = { patientId: userId };
  if (temporal?.exactDateKey) sumFilter.dateKey = temporal.exactDateKey;
  if (temporal?.minDateKey) sumFilter.dateKey = { $gte: temporal.minDateKey };

  const candidateSummaries = sharedOnly
    ? []
    : await DailyMemorySummary.find(sumFilter).sort({ dateKey: -1 }).limit(15).lean();

  const matchedSummaries = candidateSummaries
    .filter(s => {
      if (temporal) return true;
      if (matchedPersons.some(p => (s.peopleMentioned || []).some(pm => pm.toLowerCase().includes(p.name.toLowerCase())))) {
        return true;
      }
      const hay = `${s.summaryText || ''} ${(s.highlights || []).join(' ')} ${(s.peopleMentioned || []).join(' ')}`.toLowerCase();
      return tokens.some(t => hay.includes(t));
    })
    .slice(0, 5)
    .map(s => ({ ...s, dateLabel: formatHumanDateLabel(s.dateKey, todayKey) }));

  const entryFilter = { patientId: userId };
  if (sharedOnly) entryFilter.sharedWithFamily = true;
  if (temporal?.exactDateKey) entryFilter.dateKey = temporal.exactDateKey;
  const rawEntries = await MemoryEntry.find(entryFilter).sort({ dateKey: -1, recordedAt: -1 }).limit(30).lean();
  const matchedEntries = rawEntries
    .filter(e => {
      if (temporal && tokens.length === 0 && matchedPersons.length === 0) return true;
      const hay = `${e.title || ''} ${e.transcript || ''} ${(e.peopleMentioned || []).join(' ')} ${(e.placesMentioned || []).join(' ')}`.toLowerCase();
      return matchedPersons.some(p => hay.includes(p.name.toLowerCase())) || tokens.some(t => hay.includes(t));
    })
    .slice(0, 5);

  const enrichedPersons = [];
  for (const p of matchedPersons) {
    const pMems = await Memory.find({
      userId,
      personId: p._id,
      ...(sharedOnly ? { sharedWithFamily: true } : {})
    }).sort({ createdAt: -1 }).limit(5).lean();
    enrichedPersons.push({
      ...p,
      memoryReminder: buildNaturalPersonReminder(p, pMems)
    });
  }

  const retrievalCount =
    topMemories.length + matchedConversations.length + matchedEntries.length + matchedSummaries.length + enrichedPersons.length;

  return {
    matchedMemories: topMemories,
    matchedPersons: enrichedPersons,
    matchedConversations,
    matchedSummaries,
    matchedEntries,
    retrievalCount,
    temporalIntent: temporal
  };
}

/**
 * Answers Ask Saathi questions strictly grounded in retrieved user records.
 * Never fabricates personal history; returns honest not-found message when empty.
 */
async function askSaathiGrounded({
  patient,
  query,
  history = [],
  language = null,
  clientDateKey = null,
  sharedOnly = false
}) {
  const userId = patient?._id;
  const cleanQuery = String(query || '').trim();
  const hasKannadaScript = /[\u0C80-\u0CFF]/.test(cleanQuery);
  const targetLang = hasKannadaScript
    ? 'kn'
    : normalizeLangCode(language || patient?.preferredLanguage || patient?.language || 'en');

  const notFoundReply = targetLang === 'kn'
    ? 'ನನ್ನ ಬಳಿ ಇನ್ನೂ ಆ ನೆನಪು ದಾಖಲಾಗಿಲ್ಲ. ಅದರ ಬಗ್ಗೆ ನೀವು ನನಗೆ ಹೇಳಲು ಬಯಸುತ್ತೀರಾ?'
    : "I don't have that memory recorded yet. Would you like to tell me about it?";

  if (!userId || !cleanQuery) {
    return {
      reply: notFoundReply,
      matchedMemories: [],
      matchedPersons: [],
      matchedConversations: [],
      matchedSummaries: [],
      retrievalCount: 0,
      source: 'no_match'
    };
  }

  const retrieval = await retrieveRelevantMemories({
    userId,
    query: cleanQuery,
    sharedOnly,
    limit: 10,
    todayDateKey: clientDateKey
  });

  if (retrieval.retrievalCount === 0) {
    return {
      reply: notFoundReply,
      matchedMemories: [],
      matchedPersons: [],
      matchedConversations: [],
      matchedSummaries: [],
      retrievalCount: 0,
      source: 'no_match'
    };
  }

  let replyText = '';
  let source = 'retrieval_grounded';

  if (isGeminiConfigured()) {
    const personBlock = retrieval.matchedPersons
      .map((p, idx) => `${idx + 1}. [Person: ${p.name} | Relation: ${p.relationship || 'unspecified'} | Location: ${p.location || 'unspecified'} | Occupation: ${p.occupation || 'unspecified'} | Family: ${p.familyDetails || 'unspecified'}] ${p.memoryReminder}`)
      .join('\n');

    const memBlock = retrieval.matchedMemories
      .map((m, idx) => `${idx + 1}. [${m.dateLabel} | ${m.dateKey} | Category: ${m.category} | Status: ${m.status}${m.personName ? ` | Person: ${m.personName}` : ''}] ${m.content}`)
      .join('\n');

    const convBlock = retrieval.matchedConversations
      .map((c, idx) => `${idx + 1}. [${c.dateLabel} | ${c.dateKey}${c.personName ? ` | With: ${c.personName}` : ''}] "${c.title}": ${c.transcript || c.aiSummary}`)
      .join('\n');

    const sumBlock = retrieval.matchedSummaries
      .map((s, idx) => `${idx + 1}. [${s.dateLabel} | ${s.dateKey}] ${s.summaryText}`)
      .join('\n');

    const langInstruction = targetLang === 'kn'
      ? 'Respond warmly and clearly in Kannada (ಕನ್ನಡ script).'
      : targetLang === 'hi'
        ? 'Respond warmly and clearly in Hindi (हिन्दी).'
        : targetLang === 'as'
          ? 'Respond warmly and clearly in Assamese (অসমীয়া).'
          : 'Respond warmly and clearly in English.';

    const systemInstruction = `You are Saathi, the gentle personal memory companion for ${patient.name || 'the user'}.
${langInstruction}
ONLY state facts explicitly present in the retrieved records below. Mention dates or relative days when helpful.
If an item has status "needs_confirmation", gently note that it was uncertain and needs confirmation.
If the retrieved records do NOT answer the user's question, reply strictly with: "${notFoundReply}"

MATCHED PERSON PROFILES:
${personBlock || 'None'}

RETRIEVED STRUCTURED MEMORIES:
${memBlock || 'None'}

RELEVANT CONVERSATIONS:
${convBlock || 'None'}

DAILY SUMMARIES:
${sumBlock || 'None'}`;

    const contents = [];
    for (const h of (Array.isArray(history) ? history.slice(-4) : [])) {
      const txt = h?.content || h?.text || '';
      if (txt) {
        contents.push({
          role: (h.role === 'user' || h.sender === 'user') ? 'user' : 'model',
          parts: [{ text: txt }]
        });
      }
    }
    contents.push({ role: 'user', parts: [{ text: cleanQuery }] });

    const gen = await generateWithGeminiFallback({
      contents,
      config: { systemInstruction, temperature: 0.2, maxOutputTokens: 350 },
      minLength: 4
    });

    if (gen.ok && gen.text) {
      replyText = gen.text;
      source = `gemini:${gen.model}`;
    }
  }

  // Deterministic retrieval-grounded fallback when Gemini is unavailable
  if (!replyText) {
    if (retrieval.matchedMemories.length > 0) {
      const top = retrieval.matchedMemories.slice(0, 3);
      if (retrieval.matchedPersons.length === 1 && !retrieval.temporalIntent) {
        const reminder = retrieval.matchedPersons[0].memoryReminder;
        const details = top.map(m => `${m.dateLabel} (${m.dateKey}): ${m.content}`).join(' • ');
        replyText = targetLang === 'kn'
          ? `${reminder} ದಾಖಲಾದ ನೆನಪುಗಳು: ${details}`
          : `${reminder} Recorded memories: ${details}`;
      } else {
        const lines = top.map(m => `${m.dateLabel} (${m.dateKey}): ${m.content}`);
        replyText = targetLang === 'kn'
          ? `ನಿಮ್ಮ ಸ್ಮೃತಿ ದಾಖಲೆಗಳಲ್ಲಿ ಸಿಕ್ಕ ಮಾಹಿತಿ: ${lines.join(' • ')}`
          : `Based on your saved memories: ${lines.join(' • ')}`;
      }
    } else if (retrieval.matchedPersons.length > 0) {
      replyText = retrieval.matchedPersons[0].memoryReminder;
    } else if (retrieval.matchedSummaries.length > 0) {
      const s = retrieval.matchedSummaries[0];
      replyText = `${s.dateLabel} (${s.dateKey}): ${s.summaryText}`;
    } else if (retrieval.matchedConversations.length > 0) {
      const c = retrieval.matchedConversations[0];
      replyText = `${c.dateLabel} (${c.dateKey}): "${c.transcript || c.aiSummary}"`;
    } else if (retrieval.matchedEntries.length > 0) {
      const e = retrieval.matchedEntries[0];
      replyText = `${e.dateKey}: "${e.transcript || e.title}"`;
    } else {
      replyText = notFoundReply;
    }
  }

  return {
    reply: replyText,
    matchedMemories: retrieval.matchedMemories,
    matchedPersons: retrieval.matchedPersons,
    matchedConversations: retrieval.matchedConversations,
    matchedSummaries: retrieval.matchedSummaries,
    retrievalCount: retrieval.retrievalCount,
    source
  };
}

module.exports = {
  parseTemporalIntent,
  extractQueryTokens,
  retrieveRelevantMemories,
  askSaathiGrounded
};
