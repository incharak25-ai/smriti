const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Memory = require('../models/Memory');
const Person = require('../models/Person');
const { authenticateAny, resolveAuthorizedPatient } = require('../middleware/auth');
const {
  MEMORY_CATEGORIES,
  computeSemanticEmbedding,
  normalizeCategory,
  extractStructuredMemoriesFromText,
  persistExtractedMemories
} = require('../services/memoryExtractionService');
const { retrieveRelevantMemories } = require('../services/memoryRetrievalService');
const { findPersonMatchForUser, upsertConfirmedPerson } = require('../services/personIdentificationService');
const { buildDailyMemoryGist } = require('../services/summarizationService');
const { formatDateKey, formatHumanDateLabel } = require('../services/memoryService');
const legacyMemoryRoutes = require('./memoryRoutes');

// Preserve /config-status and /media/:filename before /:memoryId param routes
router.use((req, res, next) => {
  if (req.path === '/config-status' || req.path.startsWith('/media/')) {
    return legacyMemoryRoutes(req, res, next);
  }
  return next();
});

// 1. GET /api/memories - List structured long-term memories (Categories A-J) strictly scoped to user
router.get('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const filter = { userId: auth.userId };
    if (auth.sharedOnly || req.query.scope === 'family') {
      filter.sharedWithFamily = true;
    }
    if (req.query.category && MEMORY_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (req.query.personId && mongoose.Types.ObjectId.isValid(req.query.personId)) {
      filter.personId = req.query.personId;
    }
    if (req.query.dateKey) {
      filter.dateKey = formatDateKey(req.query.dateKey);
    }
    if (req.query.status && ['confirmed', 'needs_confirmation'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const q = String(req.query.q || '').trim();
    if (q) {
      const retrieval = await retrieveRelevantMemories({
        userId: auth.userId,
        query: q,
        personId: req.query.personId || null,
        category: req.query.category || null,
        dateKey: req.query.dateKey || null,
        sharedOnly: auth.sharedOnly || req.query.scope === 'family',
        limit: 50
      });
      return res.json({
        status: 'ok',
        memories: retrieval.matchedMemories,
        persons: retrieval.matchedPersons,
        categories: MEMORY_CATEGORIES,
        count: retrieval.matchedMemories.length
      });
    }

    const todayKey = formatDateKey(new Date());
    const memories = await Memory.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      status: 'ok',
      memories: memories.map(m => ({
        ...m,
        dateLabel: formatHumanDateLabel(m.dateKey, todayKey)
      })),
      categories: MEMORY_CATEGORIES,
      count: memories.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET /api/memories/search - Intelligent hybrid memory search (keyword + semantic + person + date + event + conversation)
router.get('/search', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const result = await retrieveRelevantMemories({
      userId: auth.userId,
      query: req.query.q || '',
      personId: req.query.personId || null,
      category: req.query.category || null,
      dateKey: req.query.dateKey || null,
      fromDateKey: req.query.fromDate || null,
      toDateKey: req.query.toDate || null,
      sharedOnly: auth.sharedOnly || req.query.scope === 'family',
      limit: Math.min(50, parseInt(req.query.limit, 10) || 15),
      todayDateKey: req.query.clientDate || null
    });

    res.json({
      status: 'ok',
      ...result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /api/memories - Store a structured memory or extract memories from text
router.post('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const {
      content,
      category,
      personId = null,
      personName = '',
      tags = [],
      locations = [],
      dateKey = null,
      clientDate = null,
      confidenceScore,
      isUncertain = false,
      sharedWithFamily = false,
      sharedWithNames = [],
      retentionDays = null,
      extractFromText = false,
      confirmExtractedPeople = false,
      language = 'en'
    } = req.body || {};

    const cleanContent = String(content || '').trim();
    if (!cleanContent) {
      return res.status(400).json({ error: 'Memory content is required.' });
    }

    const targetDateKey = formatDateKey(dateKey || clientDate || new Date());
    let resolvedPerson = null;
    if (personId && mongoose.Types.ObjectId.isValid(personId)) {
      resolvedPerson = await findPersonMatchForUser(auth.userId, { personId });
    } else if (personName && String(personName).trim()) {
      resolvedPerson = await findPersonMatchForUser(auth.userId, { contactName: personName });
    }

    if (extractFromText === true) {
      const extracted = await extractStructuredMemoriesFromText(cleanContent, {
        language,
        selectedPerson: resolvedPerson
      });
      const personMap = new Map();
      if (resolvedPerson) personMap.set(resolvedPerson.name.toLowerCase(), resolvedPerson);
      if (confirmExtractedPeople === true) {
        for (const ep of extracted.people) {
          const p = await upsertConfirmedPerson(auth.userId, ep, 'conversation_confirmed');
          if (p) personMap.set(p.name.toLowerCase(), p);
        }
      }

      const saved = await persistExtractedMemories({
        userId: auth.userId,
        memories: extracted.memories,
        personMap,
        fallbackPerson: resolvedPerson,
        language,
        dateKey: targetDateKey,
        sharedWithFamily,
        retentionDays: retentionDays ?? auth.patient.retentionDays ?? null
      });
      await buildDailyMemoryGist(auth.patient, targetDateKey, { language, forceRegenerate: true });
      return res.status(201).json({
        status: 'ok',
        memories: saved,
        extractedPeople: extracted.people
      });
    }

    const uncertainFlag = Boolean(isUncertain) || (confidenceScore !== undefined && Number(confidenceScore) < 0.72);
    const resolvedScore = Number.isFinite(Number(confidenceScore))
      ? Math.max(0, Math.min(1, Number(confidenceScore)))
      : (uncertainFlag ? 0.55 : 0.92);

    const memory = new Memory({
      userId: auth.userId,
      personId: resolvedPerson ? resolvedPerson._id : null,
      personName: resolvedPerson ? resolvedPerson.name : String(personName || '').trim(),
      content: cleanContent,
      category: normalizeCategory(category),
      confidenceScore: resolvedScore,
      status: uncertainFlag ? 'needs_confirmation' : 'confirmed',
      isUncertain: uncertainFlag,
      tags: Array.isArray(tags) ? tags : [],
      locations: Array.isArray(locations) ? locations : [],
      language,
      dateKey: targetDateKey,
      sharedWithFamily: Boolean(sharedWithFamily),
      sharedWithNames: Array.isArray(sharedWithNames) ? sharedWithNames : [],
      sharedAt: sharedWithFamily ? new Date() : null,
      retentionDays: retentionDays ?? auth.patient.retentionDays ?? null,
      embedding: computeSemanticEmbedding(`${cleanContent} ${personName || ''} ${(Array.isArray(tags) ? tags : []).join(' ')}`)
    });

    await memory.save();
    if (resolvedPerson) {
      await Person.findByIdAndUpdate(resolvedPerson._id, {
        $set: { lastInteractionAt: new Date() },
        $inc: { interactionCount: 1 }
      });
    }

    await buildDailyMemoryGist(auth.patient, targetDateKey, { language, forceRegenerate: true });

    res.status(201).json({
      status: 'ok',
      memory
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. PATCH /api/memories/:memoryId - Correct / edit a memory (tracks correction history & recomputes embedding)
router.patch('/:memoryId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const query = mongoose.Types.ObjectId.isValid(req.params.memoryId)
      ? { _id: req.params.memoryId, userId: auth.userId }
      : { memoryId: req.params.memoryId, userId: auth.userId };

    const memory = await Memory.findOne(query);
    if (!memory) return res.status(404).json({ error: 'Memory not found.' });

    const { content, category, personId, tags, locations, retentionDays, confirm, dateKey } = req.body || {};

    if (typeof content === 'string' && content.trim() && content.trim() !== memory.content) {
      memory.correctionHistory.push({
        previousContent: memory.content,
        editedAt: new Date()
      });
      memory.content = content.trim();
      memory.isUncertain = false;
      memory.status = 'confirmed';
      memory.confidenceScore = 1.0;
    }

    if (category !== undefined) memory.category = normalizeCategory(category);
    if (Array.isArray(tags)) memory.tags = tags;
    if (Array.isArray(locations)) memory.locations = locations;
    if (retentionDays !== undefined) memory.retentionDays = retentionDays === null ? null : Number(retentionDays);
    if (dateKey) memory.dateKey = formatDateKey(dateKey);
    if (confirm === true) {
      memory.status = 'confirmed';
      memory.isUncertain = false;
      memory.confidenceScore = Math.max(0.9, memory.confidenceScore || 0.9);
    }

    if (personId !== undefined) {
      if (!personId) {
        memory.personId = null;
      } else if (mongoose.Types.ObjectId.isValid(personId)) {
        const p = await Person.findOne({ _id: personId, userId: auth.userId });
        if (!p) return res.status(404).json({ error: 'Target person not found.' });
        memory.personId = p._id;
        memory.personName = p.name;
      }
    }

    memory.embedding = computeSemanticEmbedding(
      `${memory.content} ${memory.personName || ''} ${(memory.tags || []).join(' ')}`
    );

    await memory.save();
    await buildDailyMemoryGist(auth.patient, memory.dateKey, { forceRegenerate: true });

    res.json({ status: 'ok', memory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. POST /api/memories/:memoryId/confirm - Explicitly confirm an uncertain memory
router.post('/:memoryId/confirm', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const query = mongoose.Types.ObjectId.isValid(req.params.memoryId)
      ? { _id: req.params.memoryId, userId: auth.userId }
      : { memoryId: req.params.memoryId, userId: auth.userId };

    const memory = await Memory.findOne(query);
    if (!memory) return res.status(404).json({ error: 'Memory not found.' });

    if (typeof req.body?.correctedContent === 'string' && req.body.correctedContent.trim()) {
      memory.correctionHistory.push({ previousContent: memory.content, editedAt: new Date() });
      memory.content = req.body.correctedContent.trim();
    }
    memory.status = 'confirmed';
    memory.isUncertain = false;
    memory.confidenceScore = 1.0;
    memory.embedding = computeSemanticEmbedding(`${memory.content} ${memory.personName || ''} ${(memory.tags || []).join(' ')}`);

    await memory.save();
    res.json({ status: 'ok', memory });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. PATCH /api/memories/:memoryId/share - Grant or revoke family sharing permissions
router.patch('/:memoryId/share', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const query = mongoose.Types.ObjectId.isValid(req.params.memoryId)
      ? { _id: req.params.memoryId, userId: auth.userId }
      : { memoryId: req.params.memoryId, userId: auth.userId };

    const memory = await Memory.findOne(query);
    if (!memory) return res.status(404).json({ error: 'Memory not found.' });

    const nextShared = typeof req.body?.sharedWithFamily === 'boolean'
      ? req.body.sharedWithFamily
      : !memory.sharedWithFamily;

    memory.sharedWithFamily = nextShared;
    memory.sharedAt = nextShared ? new Date() : null;
    memory.sharedWithNames = nextShared && Array.isArray(req.body?.sharedWithNames)
      ? req.body.sharedWithNames
      : (nextShared ? memory.sharedWithNames : []);

    await memory.save();
    res.json({
      status: 'ok',
      memory,
      message: nextShared ? 'Memory shared with family.' : 'Family sharing permission revoked.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. DELETE /api/memories/:memoryId - Delete a memory
router.delete('/:memoryId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const query = mongoose.Types.ObjectId.isValid(req.params.memoryId)
      ? { _id: req.params.memoryId, userId: auth.userId }
      : { memoryId: req.params.memoryId, userId: auth.userId };

    const deleted = await Memory.findOneAndDelete(query);
    if (!deleted) return res.status(404).json({ error: 'Memory not found.' });

    await buildDailyMemoryGist(auth.patient, deleted.dateKey, { forceRegenerate: true });
    res.json({ status: 'ok', deletedId: deleted._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delegate all legacy /:patientId/* and /media/* endpoints to memoryRoutes.js
router.use('/', legacyMemoryRoutes);

module.exports = router;
