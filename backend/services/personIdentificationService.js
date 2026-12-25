const mongoose = require('mongoose');
const Person = require('../models/Person');
const Memory = require('../models/Memory');
const Conversation = require('../models/Conversation');

/**
 * Builds a warm, concise natural memory reminder strictly from stored Person attributes
 * and retrieved associated Memory records. Never fabricates unknown facts.
 */
function buildNaturalPersonReminder(person, memories = [], conversations = []) {
  if (!person) return '';
  const parts = [];

  if (person.relationship) {
    parts.push(`${person.name} is your ${person.relationship.toLowerCase()}.`);
  } else {
    parts.push(`${person.name} is in your personal contacts.`);
  }

  const bioBits = [];
  if (person.location) bioBits.push(`lives in ${person.location}`);
  if (person.occupation) {
    const occ = person.occupation.toLowerCase();
    const article = /^[aeiou]/.test(occ) ? 'an' : 'a';
    bioBits.push(`works as ${article} ${occ}`);
  }
  if (person.familyDetails) {
    const fd = person.familyDetails.trim();
    bioBits.push(fd.toLowerCase().startsWith('has ') ? fd.toLowerCase() : fd);
  }
  if (bioBits.length > 0) {
    if (bioBits.length === 1) {
      parts.push(`They ${bioBits[0]}.`);
    } else if (bioBits.length === 2) {
      parts.push(`They ${bioBits[0]} and ${bioBits[1]}.`);
    } else {
      parts.push(`They ${bioBits[0]}, ${bioBits[1]} and ${bioBits[2]}.`);
    }
  }

  const confirmedMems = (memories || []).filter(m => m.status !== 'needs_confirmation');
  const futurePlan = confirmedMems.find(m => m.category === 'future_plans' || m.category === 'I_future_plans');
  const promiseMem = confirmedMems.find(m => m.category === 'promises_and_commitments' || m.category === 'J_promises_and_commitments');
  const recentHighlight = futurePlan || promiseMem || confirmedMems[0];

  if (recentHighlight && recentHighlight.content) {
    const clean = recentHighlight.content.replace(/\.$/, '');
    parts.push(`You previously mentioned: ${clean}.`);
  } else if (Array.isArray(conversations) && conversations.length > 0) {
    const latestConv = conversations[0];
    const gist = String(latestConv.aiSummary || latestConv.transcript || '').trim();
    if (gist) {
      parts.push(`Last conversation gist: ${gist.replace(/\.$/, '')}.`);
    }
  }

  return parts.join(' ');
}

function normalizeName(name = '') {
  return String(name || '').trim().toLowerCase();
}

/**
 * Resolves a person strictly within a single userId scope.
 */
async function findPersonMatchForUser(
  userId,
  { personId = null, contactName = null, speakerLabel = null, speakerIdConsentGiven = false } = {}
) {
  if (!userId) return null;

  if (personId && mongoose.Types.ObjectId.isValid(personId)) {
    const direct = await Person.findOne({ _id: personId, userId });
    if (direct) return direct;
  }

  if (speakerIdConsentGiven && speakerLabel) {
    const cleanSpeaker = String(speakerLabel).trim();
    if (cleanSpeaker) {
      const bySpeaker = await Person.findOne({
        userId,
        voicePrintConsent: true,
        speakerLabel: new RegExp(`^${cleanSpeaker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      });
      if (bySpeaker) return bySpeaker;
    }
  }

  if (contactName && String(contactName).trim()) {
    const needle = String(contactName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${needle}$`, 'i');
    const byName = await Person.findOne({
      userId,
      $or: [{ name: regex }, { aliases: regex }]
    });
    if (byName) return byName;
  }

  return null;
}

/**
 * Creates or updates a Person profile strictly after explicit confirmation or selection.
 */
async function upsertConfirmedPerson(userId, candidate = {}, source = 'conversation_confirmed') {
  if (!userId || !candidate?.name) return null;
  const cleanName = String(candidate.name).trim();
  const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let person = await Person.findOne({
    userId,
    $or: [
      { name: new RegExp(`^${escaped}$`, 'i') },
      { aliases: new RegExp(`^${escaped}$`, 'i') }
    ]
  });

  if (!person) {
    person = new Person({
      userId,
      name: cleanName,
      relationship: candidate.relationship || '',
      location: candidate.location || '',
      occupation: candidate.occupation || '',
      familyDetails: candidate.familyDetails || '',
      preferences: Array.isArray(candidate.preferences) ? candidate.preferences : [],
      contactPhone: candidate.contactPhone || '',
      notes: candidate.notes || '',
      confirmedByUser: true,
      identificationSource: source,
      voicePrintConsent: Boolean(candidate.voicePrintConsent),
      speakerLabel: candidate.voicePrintConsent ? (candidate.speakerLabel || '') : '',
      firstMentionedAt: new Date(),
      lastInteractionAt: new Date(),
      interactionCount: 1
    });
    await person.save();
    return person;
  }

  if (!person.relationship && candidate.relationship) person.relationship = candidate.relationship;
  if (!person.location && candidate.location) person.location = candidate.location;
  if (!person.occupation && candidate.occupation) person.occupation = candidate.occupation;
  if (!person.familyDetails && candidate.familyDetails) person.familyDetails = candidate.familyDetails;
  if (Array.isArray(candidate.preferences) && candidate.preferences.length > 0) {
    person.preferences = Array.from(new Set([...(person.preferences || []), ...candidate.preferences]));
  }
  person.confirmedByUser = true;
  person.lastInteractionAt = new Date();
  person.interactionCount = (person.interactionCount || 0) + 1;
  await person.save();
  return person;
}

async function createPerson(userId, payload = {}) {
  const name = String(payload.name || '').trim();
  if (!name) {
    throw new Error('Person name is required.');
  }
  const voicePrintConsent = Boolean(payload.voicePrintConsent);
  const faceConsent = Boolean(payload.faceRecognitionConsent);
  const initialFaceEmbeddings = [];
  if (faceConsent && Array.isArray(payload.faceEmbedding) && payload.faceEmbedding.length >= 64) {
    initialFaceEmbeddings.push(normalizeFaceEmbedding(payload.faceEmbedding));
  }

  const person = new Person({
    userId,
    name,
    aliases: Array.isArray(payload.aliases) ? payload.aliases : [],
    relationship: String(payload.relationship || '').trim(),
    location: String(payload.location || '').trim(),
    occupation: String(payload.occupation || '').trim(),
    familyDetails: String(payload.familyDetails || '').trim(),
    preferences: Array.isArray(payload.preferences) ? payload.preferences : [],
    importantFacts: Array.isArray(payload.importantFacts) ? payload.importantFacts : [],
    contactPhone: String(payload.contactPhone || '').trim(),
    photoUrl: payload.photoUrl || null,
    notes: String(payload.notes || '').trim(),
    confirmedByUser: payload.confirmedByUser !== false,
    identificationSource: payload.identificationSource || 'manual',
    voicePrintConsent,
    speakerLabel: voicePrintConsent ? String(payload.speakerLabel || '').trim() : '',
    faceEmbeddings: initialFaceEmbeddings,
    faceRecognitionConsent: faceConsent && initialFaceEmbeddings.length > 0,
    faceEnrolledAt: faceConsent && initialFaceEmbeddings.length > 0 ? new Date() : null,
    firstMentionedAt: payload.firstMentionedAt ? new Date(payload.firstMentionedAt) : new Date(),
    lastInteractionAt: payload.lastInteractionAt ? new Date(payload.lastInteractionAt) : new Date()
  });

  await person.save();
  return person;
}

function normalizeFaceEmbedding(vec) {
  if (!Array.isArray(vec) || vec.length < 64 || vec.length > 1024) {
    throw new Error('Face embedding must be a numeric vector between 64 and 1024 dimensions.');
  }
  const nums = vec.map(Number);
  if (nums.some(n => !Number.isFinite(n))) {
    throw new Error('Face embedding contains invalid non-finite values.');
  }
  const norm = Math.sqrt(nums.reduce((sum, v) => sum + v * v, 0));
  if (norm < 1e-6) {
    throw new Error('Face embedding vector cannot be all zeros.');
  }
  return nums.map(v => Number((v / norm).toFixed(6)));
}

function faceCosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    const va = Number(a[i]) || 0;
    const vb = Number(b[i]) || 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 1e-9 ? dot / denom : 0;
}

function sanitizePersonForClient(personDoc) {
  if (!personDoc) return personDoc;
  const plain = typeof personDoc.toObject === 'function' ? personDoc.toObject() : { ...personDoc };
  const embeddings = Array.isArray(plain.faceEmbeddings) ? plain.faceEmbeddings : [];
  plain.faceSampleCount = embeddings.length;
  delete plain.faceEmbeddings;
  return plain;
}

async function enrollPersonFace(userId, personId, embedding, { consent = false } = {}) {
  if (consent !== true) {
    throw new Error('Explicit consent is required before enrolling facial recognition data.');
  }
  if (!mongoose.Types.ObjectId.isValid(personId)) {
    throw new Error('Invalid personId format.');
  }
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) return null;

  const normalized = normalizeFaceEmbedding(embedding);
  const existing = Array.isArray(person.faceEmbeddings) ? person.faceEmbeddings : [];
  const next = [...existing, normalized].slice(-5);

  person.faceEmbeddings = next;
  person.faceRecognitionConsent = true;
  person.faceEnrolledAt = new Date();
  await person.save();
  return person;
}

async function revokePersonFaceData(userId, personId) {
  if (!mongoose.Types.ObjectId.isValid(personId)) {
    throw new Error('Invalid personId format.');
  }
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) return null;
  person.faceEmbeddings = [];
  person.faceRecognitionConsent = false;
  person.faceEnrolledAt = null;
  await person.save();
  return person;
}

async function findBestFaceMatchForUser(
  userId,
  queryEmbedding,
  { threshold = 0.68, candidateThreshold = 0.55, touchInteraction = true } = {}
) {
  const queryVec = normalizeFaceEmbedding(queryEmbedding);
  const enrolledPeople = await Person.find({
    userId,
    faceRecognitionConsent: true,
    'faceEmbeddings.0': { $exists: true }
  }).lean();

  if (enrolledPeople.length === 0) {
    return {
      matchStatus: 'unrecognized',
      confidence: 0,
      person: null,
      memoryReminder: '',
      recentMemories: [],
      recentConversations: [],
      candidates: []
    };
  }

  const scored = enrolledPeople.map(p => {
    let bestSim = -1;
    for (const sample of p.faceEmbeddings || []) {
      const sim = faceCosineSimilarity(queryVec, sample);
      if (sim > bestSim) bestSim = sim;
    }
    return { person: p, similarity: bestSim };
  }).sort((a, b) => b.similarity - a.similarity);

  const top = scored[0];
  const confidence = Number(Math.max(0, top.similarity).toFixed(4));
  const candidates = scored
    .filter(item => item.similarity >= candidateThreshold)
    .slice(0, 3)
    .map(item => ({
      person: sanitizePersonForClient(item.person),
      confidence: Number(Math.max(0, item.similarity).toFixed(4))
    }));

  if (top.similarity < candidateThreshold) {
    return {
      matchStatus: 'unrecognized',
      confidence,
      person: null,
      memoryReminder: '',
      recentMemories: [],
      recentConversations: [],
      candidates: []
    };
  }

  const matchStatus = top.similarity >= threshold ? 'matched' : 'uncertain';
  const [recentMemories, recentConversations] = await Promise.all([
    Memory.find({ userId, personId: top.person._id }).sort({ createdAt: -1 }).limit(10).lean(),
    Conversation.find({ userId, personId: top.person._id }).sort({ recordedAt: -1 }).limit(5).lean()
  ]);

  if (matchStatus === 'matched' && touchInteraction) {
    await Person.updateOne(
      { _id: top.person._id, userId },
      { $set: { lastInteractionAt: new Date() }, $inc: { interactionCount: 1 } }
    );
  }

  return {
    matchStatus,
    confidence,
    person: sanitizePersonForClient(top.person),
    memoryReminder: buildNaturalPersonReminder(top.person, recentMemories, recentConversations),
    recentMemories,
    recentConversations,
    candidates
  };
}

async function updatePerson(userId, personId, updates = {}) {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) return null;

  const editableFields = [
    'name', 'aliases', 'relationship', 'location', 'occupation',
    'familyDetails', 'preferences', 'importantFacts', 'contactPhone',
    'photoUrl', 'notes', 'confirmedByUser'
  ];
  for (const field of editableFields) {
    if (updates[field] !== undefined) {
      person[field] = updates[field];
    }
  }
  if (updates.voicePrintConsent !== undefined) {
    person.voicePrintConsent = Boolean(updates.voicePrintConsent);
    if (!person.voicePrintConsent) {
      person.speakerLabel = '';
    } else if (updates.speakerLabel !== undefined) {
      person.speakerLabel = String(updates.speakerLabel || '').trim();
    }
  } else if (updates.speakerLabel !== undefined && person.voicePrintConsent) {
    person.speakerLabel = String(updates.speakerLabel || '').trim();
  }

  await person.save();

  if (updates.name) {
    await Memory.updateMany({ userId, personId: person._id }, { $set: { personName: person.name } });
    await Conversation.updateMany({ userId, personId: person._id }, { $set: { personName: person.name } });
  }

  return person;
}

async function searchPersons(userId, query = '') {
  const clean = String(query || '').trim();
  const filter = { userId };

  if (clean) {
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { name: regex },
      { aliases: regex },
      { relationship: regex },
      { location: regex },
      { occupation: regex }
    ];
  }

  const people = await Person.find(filter).sort({ lastInteractionAt: -1, name: 1 }).lean();

  const results = [];
  for (const p of people) {
    const mems = await Memory.find({ userId, personId: p._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    results.push({
      ...sanitizePersonForClient(p),
      memoryCount: await Memory.countDocuments({ userId, personId: p._id }),
      recentMemories: mems,
      memoryReminder: buildNaturalPersonReminder(p, mems)
    });
  }
  return results;
}

async function getPersonDetailsWithHistory(userId, personId, { sharedOnly = false } = {}) {
  const person = await Person.findOne({ _id: personId, userId }).lean();
  if (!person) return null;

  const memFilter = { userId, personId: person._id };
  const convFilter = { userId, personId: person._id };
  if (sharedOnly) {
    memFilter.sharedWithFamily = true;
    convFilter.sharedWithFamily = true;
  }

  const [memories, conversations] = await Promise.all([
    Memory.find(memFilter).sort({ createdAt: -1 }).lean(),
    Conversation.find(convFilter).sort({ recordedAt: -1 }).lean()
  ]);

  return {
    person: sanitizePersonForClient(person),
    memories,
    conversations,
    memoryReminder: buildNaturalPersonReminder(person, memories, conversations)
  };
}

async function deletePerson(userId, personId, { deleteAssociatedMemories = false } = {}) {
  const person = await Person.findOneAndDelete({ _id: personId, userId });
  if (!person) return null;

  if (deleteAssociatedMemories) {
    await Memory.deleteMany({ userId, personId: person._id });
  } else {
    await Memory.updateMany({ userId, personId: person._id }, { $set: { personId: null } });
  }
  await Conversation.updateMany({ userId, personId: person._id }, { $set: { personId: null, identityConfirmed: false } });

  return person;
}

async function mergePersons(userId, primaryPersonId, duplicatePersonId) {
  if (String(primaryPersonId) === String(duplicatePersonId)) {
    throw new Error('Cannot merge a person profile with itself.');
  }

  const [primary, duplicate] = await Promise.all([
    Person.findOne({ _id: primaryPersonId, userId }),
    Person.findOne({ _id: duplicatePersonId, userId })
  ]);

  if (!primary || !duplicate) {
    throw new Error('Both person profiles must belong to the same authenticated user.');
  }

  const aliasSet = new Set([
    ...(primary.aliases || []),
    ...(duplicate.aliases || [])
  ]);
  if (normalizeName(duplicate.name) !== normalizeName(primary.name)) {
    aliasSet.add(duplicate.name);
  }
  primary.aliases = Array.from(aliasSet);
  if (!primary.relationship && duplicate.relationship) primary.relationship = duplicate.relationship;
  if (!primary.location && duplicate.location) primary.location = duplicate.location;
  if (!primary.occupation && duplicate.occupation) primary.occupation = duplicate.occupation;
  if (!primary.familyDetails && duplicate.familyDetails) primary.familyDetails = duplicate.familyDetails;
  if (!primary.contactPhone && duplicate.contactPhone) primary.contactPhone = duplicate.contactPhone;
  if (!primary.photoUrl && duplicate.photoUrl) primary.photoUrl = duplicate.photoUrl;
  primary.preferences = Array.from(new Set([...(primary.preferences || []), ...(duplicate.preferences || [])]));
  primary.importantFacts = Array.from(new Set([...(primary.importantFacts || []), ...(duplicate.importantFacts || [])]));
  if (duplicate.faceRecognitionConsent && Array.isArray(duplicate.faceEmbeddings) && duplicate.faceEmbeddings.length > 0) {
    primary.faceEmbeddings = [...(primary.faceEmbeddings || []), ...duplicate.faceEmbeddings].slice(-5);
    primary.faceRecognitionConsent = true;
    primary.faceEnrolledAt = primary.faceEnrolledAt || duplicate.faceEnrolledAt || new Date();
  }
  primary.interactionCount = (primary.interactionCount || 0) + (duplicate.interactionCount || 0);
  if (duplicate.firstMentionedAt && (!primary.firstMentionedAt || duplicate.firstMentionedAt < primary.firstMentionedAt)) {
    primary.firstMentionedAt = duplicate.firstMentionedAt;
  }
  if (duplicate.lastInteractionAt && (!primary.lastInteractionAt || duplicate.lastInteractionAt > primary.lastInteractionAt)) {
    primary.lastInteractionAt = duplicate.lastInteractionAt;
  }
  primary.mergedFromIds = Array.from(new Set([...(primary.mergedFromIds || []), duplicate._id]));

  await Promise.all([
    primary.save(),
    Memory.updateMany(
      { userId, personId: duplicate._id },
      { $set: { personId: primary._id, personName: primary.name } }
    ),
    Conversation.updateMany(
      { userId, personId: duplicate._id },
      { $set: { personId: primary._id, personName: primary.name } }
    ),
    Person.deleteOne({ _id: duplicate._id, userId })
  ]);

  return primary;
}

module.exports = {
  buildNaturalPersonReminder,
  findPersonMatchForUser,
  upsertConfirmedPerson,
  createPerson,
  updatePerson,
  searchPersons,
  getPersonDetailsWithHistory,
  deletePerson,
  mergePersons,
  normalizeFaceEmbedding,
  faceCosineSimilarity,
  sanitizePersonForClient,
  enrollPersonFace,
  revokePersonFaceData,
  findBestFaceMatchForUser
};
