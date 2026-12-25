const { isGeminiConfigured, generateWithGeminiFallback } = require('./geminiService');
const { formatDateKey, normalizeLangCode, detectExplicitMoodFromText } = require('./memoryService');
const Memory = require('../models/Memory');

const EMBEDDING_DIM = 128;

const SEMANTIC_CONCEPTS = [
  ['family', 'daughter', 'son', 'wife', 'husband', 'grandson', 'granddaughter', 'mother', 'father', 'sister', 'brother', 'aunt', 'uncle', 'cousin', 'ಮಗಳು', 'ಮಗ', 'ಪತ್ನಿ', 'ಕುಟುಂಬ'],
  ['friend', 'neighbor', 'acquaintance', 'colleague', 'classmate', 'companion', 'ಸ್ನೇಹಿತ'],
  ['visit', 'visiting', 'plan', 'planning', 'upcoming', 'next', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'tomorrow', 'travel', 'trip', 'ಭೇಟಿ'],
  ['promise', 'promised', 'commitment', 'committed', 'assured', 'vow', 'remind me', 'will call', 'will send', 'ಮಾತು', 'ಭರವಸೆ'],
  ['doctor', 'medicine', 'tablet', 'pill', 'hospital', 'clinic', 'appointment', 'checkup', 'bp', 'health', 'dose', 'ಡಾಕ್ಟರ್', 'ಔಷಧಿ', 'ವೈದ್ಯರು'],
  ['live', 'lives', 'city', 'village', 'mysore', 'guwahati', 'shillong', 'bengaluru', 'bangalore', 'jorhat', 'house', 'home', 'ಊರು', 'ಮನೆ'],
  ['teacher', 'doctor', 'engineer', 'nurse', 'artist', 'retired', 'job', 'work', 'works', 'occupation', 'school', 'college', 'ಕೆಲಸ', 'ಶಿಕ್ಷಕ'],
  ['children', 'kids', 'child', 'born', 'birthday', 'wedding', 'anniversary', 'festival', 'bihu', 'celebration', 'ಮಕ್ಕಳು'],
  ['like', 'likes', 'love', 'loves', 'favorite', 'favourite', 'prefer', 'prefers', 'enjoy', 'enjoys', 'tea', 'coffee', 'music', 'flower', 'ಇಷ್ಟ'],
  ['walk', 'walking', 'breakfast', 'lunch', 'dinner', 'sleep', 'morning', 'evening', 'garden', 'market', 'prayer', 'temple', 'ನಡಿಗೆ']
];

const UNCERTAINTY_REGEX = /\b(maybe|perhaps|not sure|unsure|i think|probably|might|possibly|guess|could be|forgotten if)\b|(ಬಹುಶಃ|ಗೊತ್ತಿಲ್ಲ|ಅನಿಸುತ್ತದೆ)/i;

const RELATIONSHIP_TERMS = [
  'daughter', 'son', 'wife', 'husband', 'grandson', 'granddaughter',
  'mother', 'father', 'sister', 'brother', 'niece', 'nephew',
  'cousin', 'aunt', 'uncle', 'friend', 'neighbor', 'neighbour',
  'doctor', 'caregiver', 'nurse', 'colleague', 'teacher', 'son-in-law', 'daughter-in-law'
];

function capitalize(str = '') {
  const s = String(str).trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fnv1aHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates a deterministic normalized 128-dim vector representation
 * combining word stems, character trigrams, and semantic concept buckets
 * so cosine similarity works consistently both offline and with Gemini.
 */
function computeSemanticEmbedding(text = '') {
  const vec = new Float64Array(EMBEDDING_DIM);
  const clean = String(text || '').toLowerCase().trim();
  if (!clean) return Array.from(vec);

  const tokens = clean
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const tok of tokens) {
    const stem = tok.replace(/(ing|ed|es|s)$/i, '');
    const idx1 = fnv1aHash(`w:${tok}`) % EMBEDDING_DIM;
    const idx2 = fnv1aHash(`s:${stem}`) % EMBEDDING_DIM;
    vec[idx1] += 2.0;
    vec[idx2] += 1.4;

    if (tok.length >= 3) {
      for (let i = 0; i <= tok.length - 3; i++) {
        const tri = tok.slice(i, i + 3);
        const triIdx = fnv1aHash(`t:${tri}`) % EMBEDDING_DIM;
        vec[triIdx] += 0.65;
      }
    }
  }

  // Semantic concept dimensions encoded at stable projected indices
  SEMANTIC_CONCEPTS.forEach((group, cIdx) => {
    const hit = group.some(term => clean.includes(term));
    if (hit) {
      const slotA = (cIdx * 11 + 3) % EMBEDDING_DIM;
      const slotB = (cIdx * 17 + 7) % EMBEDDING_DIM;
      vec[slotA] += 2.5;
      vec[slotB] += 2.0;
    }
  });

  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < EMBEDDING_DIM; i++) {
      vec[i] = Number((vec[i] / norm).toFixed(6));
    }
  }

  return Array.from(vec);
}

function cosineSimilarity(a = [], b = []) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) return 0;
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = Number(a[i]) || 0;
    const vb = Number(b[i]) || 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function splitSentences(text = '') {
  return String(text || '')
    .split(/(?<=[.!?।])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

function inferCategory(sentence, relationship = '') {
  const s = sentence.toLowerCase();
  if (/\b(promise|promised|pledge|commit|committed|assured|make sure i)\b/i.test(s) || s.includes('ಭರವಸೆ')) {
    return 'promises_and_commitments';
  }
  if (/\b(plan|planning|going to visit|will visit|coming on|upcoming|next sunday|next monday|next tuesday|next wednesday|next thursday|next friday|next saturday|next week|next month|tomorrow)\b/i.test(s) || s.includes('ಭೇಟಿ')) {
    return 'future_plans';
  }
  if (/\b(doctor|appointment|clinic|hospital|medicine|tablet|pill|prescription|checkup|check-up|bp|sugar)\b/i.test(s) || s.includes('ಔಷಧಿ') || s.includes('ವೈದ್ಯ')) {
    return 'medical_appointments_and_reminders';
  }
  if (/\b(prefer|prefers|favorite|favourite|loves|likes|enjoys|fond of|dislikes)\b/i.test(s) || s.includes('ಇಷ್ಟ')) {
    return 'personal_preferences';
  }
  if (/\b(wedding|birthday|anniversary|festival|bihu|graduated|retired|marriage|born|funeral|ceremony)\b/i.test(s)) {
    return 'important_life_events';
  }
  if (/\b(friend|neighbor|neighbour|acquaintance|classmate|colleague)\b/i.test(s) || /friend|neighbor|colleague/i.test(relationship)) {
    return 'friends_and_acquaintances';
  }
  if (/\b(daughter|son|wife|husband|grandson|granddaughter|mother|father|sister|brother|family|children|kids)\b/i.test(s) || /daughter|son|wife|husband|grandson|granddaughter|mother|father|sister|brother/i.test(relationship)) {
    return 'family_relationships';
  }
  if (/\b(walk|walked|walking|breakfast|lunch|dinner|tea|chai|market|garden|morning|evening|prayer|slept)\b/i.test(s)) {
    return 'daily_activities';
  }
  if (/\b(lives in|live in|born in|works as|is a |occupation|teacher|engineer|doctor|address)\b/i.test(s)) {
    return 'personal_information';
  }
  return 'conversations';
}

/**
 * Deterministic structured extraction from transcript (safe offline & baseline).
 * Never turns hedged/uncertain statements into high-confidence facts.
 */
function extractStructuredDeterministic(transcript, { selectedPerson = null } = {}) {
  const clean = String(transcript || '').trim();
  if (!clean) {
    return { people: [], memories: [], summary: '', mood: '' };
  }

  const sentences = splitSentences(clean);
  const mood = detectExplicitMoodFromText(clean);
  const personCandidates = new Map();

  if (selectedPerson && selectedPerson.name) {
    personCandidates.set(selectedPerson.name.toLowerCase(), {
      name: selectedPerson.name,
      relationship: selectedPerson.relationship || '',
      location: selectedPerson.location || '',
      occupation: selectedPerson.occupation || '',
      familyDetails: selectedPerson.familyDetails || '',
      preferences: [],
      confirmed: true
    });
  }

  const relTermsCase = RELATIONSHIP_TERMS.map(t => `[${t[0].toUpperCase()}${t[0]}]${t.slice(1)}`).join('|');

  // Pattern 1: "My <relationship> <Name> ..." e.g., "My daughter Ananya lives in Mysore"
  const relPattern = new RegExp(
    `\\b(?:[Mm]y|[Oo]ur)\\s+(${relTermsCase})\\s+([A-Z][a-zA-Z]{1,25}(?:\\s+[A-Z][a-zA-Z]{1,25})?)\\b`,
    'g'
  );
  let m;
  while ((m = relPattern.exec(clean)) !== null) {
    const rel = capitalize(m[1]);
    const name = m[2].trim();
    const key = name.toLowerCase();
    const existing = personCandidates.get(key) || {
      name,
      relationship: rel,
      location: '',
      occupation: '',
      familyDetails: '',
      preferences: [],
      confirmed: false
    };
    if (!existing.relationship) existing.relationship = rel;
    personCandidates.set(key, existing);
  }

  // Pattern 2: "<Name> is my <relationship>" e.g., "Ananya is my daughter"
  const revPattern = new RegExp(
    `\\b([A-Z][a-zA-Z]{1,25}(?:\\s+[A-Z][a-zA-Z]{1,25})?)\\s+is\\s+(?:[Mm]y|[Oo]ur)\\s+(${relTermsCase})\\b`,
    'g'
  );
  while ((m = revPattern.exec(clean)) !== null) {
    const name = m[1].trim();
    const rel = capitalize(m[2]);
    const key = name.toLowerCase();
    const existing = personCandidates.get(key) || {
      name,
      relationship: rel,
      location: '',
      occupation: '',
      familyDetails: '',
      preferences: [],
      confirmed: false
    };
    if (!existing.relationship) existing.relationship = rel;
    personCandidates.set(key, existing);
  }

  // Pattern 3: "met/spoke with/called <Name>" when no relationship word is present
  const contactPattern = /\b(?:met|called|visited|spoke with|talked to|spoke to)\s+([A-Z][a-zA-Z]{2,25}(?:\s+[A-Z][a-zA-Z]{2,25})?)\b/g;
  while ((m = contactPattern.exec(clean)) !== null) {
    const name = m[1].trim();
    if (/^(Today|Yesterday|Tomorrow|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|India|God)$/i.test(name)) {
      continue;
    }
    const key = name.toLowerCase();
    if (!personCandidates.has(key)) {
      personCandidates.set(key, {
        name,
        relationship: '',
        location: '',
        occupation: '',
        familyDetails: '',
        preferences: [],
        confirmed: false
      });
    }
  }

  // Enrich person attributes (location, occupation, familyDetails, preferences) across sentences
  const primaryPersonKey = personCandidates.size > 0 ? Array.from(personCandidates.keys())[0] : null;
  let activePersonKey = primaryPersonKey;

  const locationMatch = clean.match(/\blives?\s+in\s+([A-Z][a-zA-Z\s]{1,30}?)(?:[.,;]|(?:\s+(?:and|she|he|with)\b)|$)/i);
  const occupationMatch = clean.match(/\b(?:is a|is an|works as a|works as an|works as)\s+([a-zA-Z\s]{2,25}?)(?:[.,;]|(?:\s+(?:and|who|in|with)\b)|$)/i);
  const childrenMatch = clean.match(/\bhas\s+(one|two|three|four|five|\d+)\s+(child|children|kids|sons|daughters)\b/i);
  const likesMatch = clean.match(/\b(?:likes?|loves?|enjoys?|prefers?)\s+([a-zA-Z0-9\s,'-]{2,40}?)(?:[.;]|$)/i);

  if (activePersonKey && personCandidates.has(activePersonKey)) {
    const p = personCandidates.get(activePersonKey);
    if (locationMatch && !p.location) p.location = locationMatch[1].trim();
    if (occupationMatch && !p.occupation) p.occupation = capitalize(occupationMatch[1].trim());
    if (childrenMatch && !p.familyDetails) {
      p.familyDetails = `Has ${childrenMatch[1].toLowerCase()} ${childrenMatch[2].toLowerCase()}`;
    }
    if (likesMatch) p.preferences.push(likesMatch[1].trim());
  }

  // Build structured memory items from sentences while preserving pronoun context
  const memories = [];
  let lastSubjectPerson = primaryPersonKey ? personCandidates.get(primaryPersonKey)?.name : '';

  for (const sentence of sentences) {
    // Check if sentence names one of our detected persons
    let sentencePerson = '';
    for (const [, p] of personCandidates) {
      const re = new RegExp(`\\b${p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (re.test(sentence)) {
        sentencePerson = p.name;
        lastSubjectPerson = p.name;
        break;
      }
    }
    if (!sentencePerson && /\b(she|he|her|his|they)\b/i.test(sentence) && lastSubjectPerson) {
      sentencePerson = lastSubjectPerson;
    }

    const isUncertain = UNCERTAINTY_REGEX.test(sentence);
    const personObj = sentencePerson ? personCandidates.get(sentencePerson.toLowerCase()) : null;
    const category = inferCategory(sentence, personObj?.relationship || '');

    // Extract tags and locations from the sentence
    const tags = new Set();
    if (sentencePerson) tags.add(sentencePerson.toLowerCase());
    if (personObj?.relationship) tags.add(personObj.relationship.toLowerCase());
    if (personObj?.location && sentence.toLowerCase().includes(personObj.location.toLowerCase())) {
      tags.add(personObj.location.toLowerCase());
    }
    if (category === 'future_plans') tags.add('future plan');
    if (category === 'promises_and_commitments') tags.add('promise');
    if (category === 'medical_appointments_and_reminders') tags.add('medical');

    const locations = [];
    const locMatch = sentence.match(/\b(?:in|at|to|from)\s+([A-Z][a-zA-Z]{2,25}(?:\s+[A-Z][a-zA-Z]{2,25})?)\b/g);
    if (locMatch) {
      for (const lm of locMatch) {
        const place = lm.replace(/^(?:in|at|to|from)\s+/i, '').trim();
        if (!/^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|I|My|The|Today|Yesterday|Tomorrow)$/i.test(place)) {
          locations.push(place);
          tags.add(place.toLowerCase());
        }
      }
    }

    let enrichedContent = sentence;
    if (sentencePerson && /^\s*(she|he)\b/i.test(sentence)) {
      enrichedContent = sentence.replace(/^\s*(she|he)\b/i, sentencePerson);
    }

    memories.push({
      content: enrichedContent,
      category,
      personName: sentencePerson,
      confidenceScore: isUncertain ? 0.55 : 0.9,
      status: isUncertain ? 'needs_confirmation' : 'confirmed',
      isUncertain,
      tags: Array.from(tags).slice(0, 8),
      locations: Array.from(new Set(locations))
    });
  }

  return {
    people: Array.from(personCandidates.values()),
    memories,
    summary: sentences.slice(0, 2).join(' '),
    mood
  };
}

function normalizeCategory(raw) {
  const c = String(raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (Memory.CATEGORIES.includes(c)) return c;
  if (c.includes('family')) return 'family_relationships';
  if (c.includes('friend')) return 'friends_and_acquaintances';
  if (c.includes('life') || c.includes('event')) return 'important_life_events';
  if (c.includes('medical') || c.includes('medicine') || c.includes('appointment')) return 'medical_appointments_and_reminders';
  if (c.includes('prefer')) return 'personal_preferences';
  if (c.includes('future') || c.includes('plan')) return 'future_plans';
  if (c.includes('promise') || c.includes('commit')) return 'promises_and_commitments';
  if (c.includes('daily') || c.includes('activit') || c.includes('routine')) return 'daily_activities';
  if (c.includes('personal_info') || c === 'personal') return 'personal_information';
  return 'conversations';
}

/**
 * Extracts structured people profiles & categorized long-term memories (Categories A-J)
 * using Gemini JSON extraction when configured, always validated & merged with deterministic guardrails.
 */
async function extractStructuredMemoriesFromText(transcript, { language = 'en', selectedPerson = null } = {}) {
  const clean = String(transcript || '').trim();
  const baseline = extractStructuredDeterministic(clean, { selectedPerson });
  if (!clean) return baseline;

  if (!isGeminiConfigured()) {
    return { ...baseline, extractionSource: 'deterministic_nlp' };
  }

  const prompt = `Analyze this elderly user's memory/conversation transcript carefully.
Transcript (${normalizeLangCode(language)}): "${clean}"
${selectedPerson?.name ? `Pre-selected person by user: "${selectedPerson.name}" (${selectedPerson.relationship || 'unspecified relation'})` : ''}

Return STRICT valid JSON only (no markdown fences) matching this shape:
{
  "people": [
    {
      "name": "string",
      "relationship": "string (empty if not stated)",
      "location": "string (empty if not stated)",
      "occupation": "string (empty if not stated)",
      "familyDetails": "string (empty if not stated)",
      "preferences": ["string"]
    }
  ],
  "memories": [
    {
      "content": "Concise standalone factual statement preserving exact meaning from transcript",
      "category": "one of: personal_information, family_relationships, friends_and_acquaintances, important_life_events, daily_activities, medical_appointments_and_reminders, personal_preferences, conversations, future_plans, promises_and_commitments",
      "personName": "string or empty",
      "tags": ["string"],
      "locations": ["string"],
      "confidenceScore": 0.9,
      "isUncertain": false
    }
  ],
  "summary": "1-2 concise sentences summarizing ONLY stated facts",
  "mood": "Explicitly stated mood or empty string"
}

RULES:
- NEVER invent names, relationships, dates, or medical facts not explicitly present in the transcript.
- If a statement uses uncertain words ("maybe", "I think", "not sure", "might", "probably"), set "isUncertain": true and "confidenceScore" <= 0.6.
- Extract separate concise memories for identity/relationship/occupation/location, preferences, events, future plans, promises, and medical details.`;

  try {
    const res = await generateWithGeminiFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        temperature: 0.1,
        maxOutputTokens: 900
      },
      minLength: 10
    });

    if (res.ok && res.text) {
      const jsonText = res.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(jsonText);

      const aiPeople = Array.isArray(parsed.people) ? parsed.people.filter(p => p && p.name) : [];
      const aiMemories = Array.isArray(parsed.memories) ? parsed.memories.filter(m => m && m.content) : [];

      if (aiMemories.length > 0 || aiPeople.length > 0) {
        const normalizedMemories = aiMemories.map(item => {
          const isUncertain = Boolean(item.isUncertain) || UNCERTAINTY_REGEX.test(item.content);
          const rawScore = Number(item.confidenceScore);
          const confidenceScore = Number.isFinite(rawScore)
            ? Math.max(0.1, Math.min(1.0, isUncertain ? Math.min(rawScore, 0.6) : rawScore))
            : (isUncertain ? 0.55 : 0.88);
          return {
            content: String(item.content).trim(),
            category: normalizeCategory(item.category),
            personName: String(item.personName || selectedPerson?.name || '').trim(),
            confidenceScore,
            status: (isUncertain || confidenceScore < 0.72) ? 'needs_confirmation' : 'confirmed',
            isUncertain,
            tags: Array.isArray(item.tags) ? item.tags.map(t => String(t).toLowerCase()).slice(0, 8) : [],
            locations: Array.isArray(item.locations) ? item.locations.map(String) : []
          };
        });

        // Merge baseline people into AI people so nothing explicit gets dropped
        const mergedPeopleMap = new Map();
        for (const p of [...baseline.people, ...aiPeople]) {
          const key = String(p.name).trim().toLowerCase();
          if (!key) continue;
          const prev = mergedPeopleMap.get(key) || {};
          mergedPeopleMap.set(key, {
            name: p.name || prev.name,
            relationship: p.relationship || prev.relationship || '',
            location: p.location || prev.location || '',
            occupation: p.occupation || prev.occupation || '',
            familyDetails: p.familyDetails || prev.familyDetails || '',
            preferences: Array.from(new Set([...(prev.preferences || []), ...(p.preferences || [])])),
            confirmed: Boolean(prev.confirmed || p.confirmed || (selectedPerson && selectedPerson.name?.toLowerCase() === key))
          });
        }

        return {
          people: Array.from(mergedPeopleMap.values()),
          memories: normalizedMemories.length > 0 ? normalizedMemories : baseline.memories,
          summary: String(parsed.summary || baseline.summary).trim(),
          mood: String(parsed.mood || baseline.mood || '').trim(),
          extractionSource: `gemini:${res.model}`
        };
      }
    }
  } catch (err) {
    console.warn('[MemoryExtraction] Falling back to deterministic NLP extraction:', err.message);
  }

  return { ...baseline, extractionSource: 'deterministic_nlp' };
}

/**
 * Helper that persists extracted memories to MongoDB with embeddings & proper dateKey.
 */
async function persistExtractedMemories({
  userId,
  memories = [],
  conversationId = null,
  personMap = new Map(),
  fallbackPerson = null,
  language = 'en',
  dateKey = null,
  sharedWithFamily = false,
  retentionDays = null
}) {
  const cleanDateKey = formatDateKey(dateKey || new Date());
  const docsToInsert = [];

  for (const item of memories) {
    const content = String(item.content || '').trim();
    if (!content) continue;

    const pKey = String(item.personName || '').trim().toLowerCase();
    const matchedPerson = (pKey && personMap.get(pKey)) || fallbackPerson || null;
    const isUncertain = Boolean(item.isUncertain) || UNCERTAINTY_REGEX.test(content) || Number(item.confidenceScore) < 0.72;

    docsToInsert.push({
      userId,
      personId: matchedPerson ? matchedPerson._id : null,
      personName: matchedPerson ? matchedPerson.name : (item.personName || ''),
      content,
      category: normalizeCategory(item.category),
      sourceConversationId: conversationId,
      confidenceScore: Number.isFinite(Number(item.confidenceScore)) ? Number(item.confidenceScore) : (isUncertain ? 0.55 : 0.88),
      status: isUncertain ? 'needs_confirmation' : 'confirmed',
      isUncertain,
      tags: Array.isArray(item.tags) ? item.tags : [],
      locations: Array.isArray(item.locations) ? item.locations : [],
      language: normalizeLangCode(language),
      dateKey: cleanDateKey,
      sharedWithFamily: Boolean(sharedWithFamily),
      sharedAt: sharedWithFamily ? new Date() : null,
      retentionDays: retentionDays ?? null,
      embedding: computeSemanticEmbedding(`${content} ${item.personName || ''} ${(item.tags || []).join(' ')}`)
    });
  }

  if (docsToInsert.length === 0) return [];
  return await Memory.insertMany(docsToInsert);
}

module.exports = {
  EMBEDDING_DIM,
  MEMORY_CATEGORIES: Memory.CATEGORIES,
  UNCERTAINTY_REGEX,
  computeSemanticEmbedding,
  cosineSimilarity,
  normalizeCategory,
  extractStructuredDeterministic,
  extractStructuredMemoriesFromText,
  persistExtractedMemories
};
