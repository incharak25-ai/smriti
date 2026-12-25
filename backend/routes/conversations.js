const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Patient = require('../models/patient');
const Caregiver = require('../models/Caregiver');
const Conversation = require('../models/Conversation');
const Memory = require('../models/Memory');
const {
  JWT_SECRET,
  authenticateAny,
  resolveAuthorizedPatient,
  caregiverHasAccessToPatient
} = require('../middleware/auth');
const {
  saveBase64MediaToDisk,
  resolveMediaPathSafe,
  deleteDiskMediaIfLocal,
  transcribeMedia
} = require('../services/speechService');
const {
  extractStructuredMemoriesFromText,
  persistExtractedMemories
} = require('../services/memoryExtractionService');
const {
  findPersonMatchForUser,
  upsertConfirmedPerson,
  buildNaturalPersonReminder
} = require('../services/personIdentificationService');
const { buildDailyMemoryGist } = require('../services/summarizationService');
const { formatDateKey, normalizeLangCode } = require('../services/memoryService');

// GET /api/conversations/media/:filename - Protected media download/playback
router.get('/media/:filename', async (req, res) => {
  try {
    const filePath = resolveMediaPathSafe(req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Media file not found' });
    }

    const token =
      (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null) ||
      (typeof req.query.token === 'string' ? req.query.token : null);

    if (!token) {
      return res.status(401).json({ error: 'Authentication required to stream protected media.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired media token.' });
    }

    const mediaUrl = `/api/conversations/media/${path.basename(filePath)}`;
    const conv = await Conversation.findOne({ mediaUrl }).lean();
    if (!conv) {
      return res.status(404).json({ error: 'Conversation media record not found.' });
    }

    if (decoded.type === 'patient' || decoded.patientId) {
      const pid = String(decoded.patientId || decoded.id);
      if (pid !== String(conv.userId)) {
        return res.status(403).json({ error: 'Forbidden: You cannot access another user’s media.' });
      }
    } else if (decoded.id) {
      const [cg, pat] = await Promise.all([
        Caregiver.findById(decoded.id).lean(),
        Patient.findById(conv.userId).lean()
      ]);
      if (!cg || !pat || !caregiverHasAccessToPatient(cg, pat) || !conv.sharedWithFamily) {
        return res.status(403).json({ error: 'Forbidden: Media not shared or unauthorized.' });
      }
    } else {
      return res.status(401).json({ error: 'Unauthorized token.' });
    }

    return res.sendFile(filePath);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/conversations - List conversations for authenticated user
router.get('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const filter = { userId: auth.userId };
    if (auth.sharedOnly) filter.sharedWithFamily = true;
    if (req.query.personId && mongoose.Types.ObjectId.isValid(req.query.personId)) {
      filter.personId = req.query.personId;
    }
    if (req.query.dateKey) {
      filter.dateKey = formatDateKey(req.query.dateKey);
    }

    const conversations = await Conversation.find(filter)
      .sort({ recordedAt: -1 })
      .limit(100)
      .lean();

    res.json({ status: 'ok', conversations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations - Save audio/video/text conversation, transcribe, extract structured memories, resolve or ask to confirm person
router.post('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const {
      title = '',
      mediaType = 'audio',
      mediaData = null,
      mediaMimeType = null,
      durationSeconds = 0,
      transcript = '',
      language = 'en',
      dateKey = null,
      clientDate = null,
      personId = null,
      contactName = null,
      confirmExtractedPeople = false,
      recordingConsentGiven = true,
      speakerIdConsentGiven = false,
      speakerLabel = null,
      sharedWithFamily = false
    } = req.body || {};

    if (!['audio', 'video', 'text'].includes(mediaType)) {
      return res.status(400).json({ error: 'mediaType must be audio, video, or text.' });
    }
    if (recordingConsentGiven === false && (personId || contactName)) {
      return res.status(400).json({ error: 'Recording consent is required before saving another person’s conversation.' });
    }

    let finalTranscript = String(transcript || '').trim();
    let transcriptionSource = finalTranscript ? 'manual' : 'none';

    if (!finalTranscript && !mediaData) {
      return res.status(400).json({ error: 'Please provide a transcript or audio/video recording.' });
    }

    if (!finalTranscript && mediaData) {
      const stt = await transcribeMedia({
        base64Data: mediaData,
        mimeType: mediaMimeType || (mediaType === 'video' ? 'video/mp4' : 'audio/m4a'),
        language: language || auth.patient.preferredLanguage || 'en'
      });
      if (stt.transcript) {
        finalTranscript = stt.transcript;
        transcriptionSource = stt.source === 'gemini' ? 'gemini' : 'device_stt';
      }
    }

    let savedMedia = null;
    if (mediaData) {
      savedMedia = saveBase64MediaToDisk(
        auth.userId,
        mediaData,
        mediaMimeType || (mediaType === 'video' ? 'video/mp4' : 'audio/m4a'),
        '/api/conversations/media'
      );
    }

    // 1. Check explicit / consented person identification (NEVER guess solely from transcript)
    let resolvedPerson = null;
    let idMethod = 'unidentified';
    const allowSpeakerId = Boolean(speakerIdConsentGiven) && Boolean(auth.patient.speakerIdConsent);

    if (personId && mongoose.Types.ObjectId.isValid(personId)) {
      resolvedPerson = await findPersonMatchForUser(auth.userId, { personId });
      if (resolvedPerson) idMethod = 'user_selected';
    } else if (contactName && String(contactName).trim()) {
      resolvedPerson = await findPersonMatchForUser(auth.userId, { contactName });
      if (resolvedPerson) idMethod = 'contact_selected';
    } else if (allowSpeakerId && speakerLabel) {
      resolvedPerson = await findPersonMatchForUser(auth.userId, {
        speakerLabel,
        speakerIdConsentGiven: true
      });
      if (resolvedPerson) idMethod = 'speaker_id_consented';
    }

    // 2. Extract structured memories and person attributes
    const extracted = await extractStructuredMemoriesFromText(finalTranscript || title, {
      language,
      selectedPerson: resolvedPerson
    });

    const personMap = new Map();
    if (resolvedPerson) {
      personMap.set(resolvedPerson.name.toLowerCase(), resolvedPerson);
      // Enrich missing bio details on selected/confirmed person
      const candidate = extracted.people.find(p => p.name.toLowerCase() === resolvedPerson.name.toLowerCase());
      if (candidate) {
        resolvedPerson = await upsertConfirmedPerson(auth.userId, {
          name: resolvedPerson.name,
          relationship: resolvedPerson.relationship || candidate.relationship,
          location: resolvedPerson.location || candidate.location,
          occupation: resolvedPerson.occupation || candidate.occupation,
          familyDetails: resolvedPerson.familyDetails || candidate.familyDetails,
          preferences: candidate.preferences
        }, idMethod === 'user_selected' ? 'user_selected' : 'conversation_confirmed');
        personMap.set(resolvedPerson.name.toLowerCase(), resolvedPerson);
      }
    } else if (confirmExtractedPeople === true && extracted.people.length > 0) {
      // Explicit opt-in by caller to create/confirm extracted person profiles immediately
      for (const p of extracted.people) {
        const confirmed = await upsertConfirmedPerson(auth.userId, p, 'conversation_confirmed');
        if (confirmed) {
          personMap.set(confirmed.name.toLowerCase(), confirmed);
          if (!resolvedPerson) resolvedPerson = confirmed;
        }
      }
      idMethod = 'extracted_confirmed';
    }

    // If person was NOT explicitly selected/confirmed, check if transcript mentioned someone who needs user confirmation
    let pendingPersonConfirmation = null;
    if (!resolvedPerson && extracted.people.length > 0) {
      const firstCandidate = extracted.people[0];
      pendingPersonConfirmation = {
        suggestedName: firstCandidate.name,
        relationship: firstCandidate.relationship || '',
        location: firstCandidate.location || '',
        occupation: firstCandidate.occupation || '',
        familyDetails: firstCandidate.familyDetails || '',
        resolved: false
      };
    }

    const targetDateKey = formatDateKey(dateKey || clientDate || new Date());
    const conversation = new Conversation({
      userId: auth.userId,
      personId: resolvedPerson ? resolvedPerson._id : null,
      personName: resolvedPerson ? resolvedPerson.name : '',
      personIdentificationMethod: idMethod,
      candidatePersonName: pendingPersonConfirmation?.suggestedName || '',
      identityConfirmed: Boolean(resolvedPerson),
      recordingConsentGiven: Boolean(recordingConsentGiven),
      speakerIdConsentGiven: Boolean(speakerIdConsentGiven),
      title: String(title || '').trim() || (mediaType === 'video' ? 'Video Diary' : mediaType === 'audio' ? 'Voice Conversation' : 'Conversation Note'),
      mediaType,
      mediaUrl: savedMedia ? savedMedia.mediaUrl : null,
      mediaMimeType: savedMedia ? (mediaMimeType || (mediaType === 'video' ? 'video/mp4' : 'audio/m4a')) : null,
      durationSeconds: Math.max(0, Math.round(Number(durationSeconds) || 0)),
      transcript: finalTranscript,
      aiSummary: extracted.summary || finalTranscript.slice(0, 180),
      transcriptionSource,
      language: normalizeLangCode(language || auth.patient.preferredLanguage),
      mood: extracted.mood || '',
      pendingPersonConfirmation,
      sharedWithFamily: Boolean(sharedWithFamily),
      dateKey: targetDateKey,
      recordedAt: new Date()
    });

    await conversation.save();

    const savedMemories = await persistExtractedMemories({
      userId: auth.userId,
      memories: extracted.memories,
      conversationId: conversation._id,
      personMap,
      fallbackPerson: resolvedPerson,
      language,
      dateKey: targetDateKey,
      sharedWithFamily,
      retentionDays: auth.patient.retentionDays ?? null
    });

    conversation.extractedMemoryIds = savedMemories.map(m => m._id);
    await conversation.save();

    const dailySummary = await buildDailyMemoryGist(auth.patient, targetDateKey, {
      language,
      forceRegenerate: true
    });

    res.status(201).json({
      status: 'ok',
      conversation,
      extractedMemories: savedMemories,
      person: resolvedPerson,
      memoryReminder: resolvedPerson ? buildNaturalPersonReminder(resolvedPerson, savedMemories) : '',
      needsPersonConfirmation: Boolean(pendingPersonConfirmation),
      pendingPersonConfirmation,
      dailySummary
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations/:conversationId/confirm-person - Confirm uncertain identity on conversation
router.post('/:conversationId/confirm-person', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const conv = await Conversation.findOne({ _id: req.params.conversationId, userId: auth.userId });
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const { personId, name, relationship, location, occupation, familyDetails } = req.body || {};
    let person = null;
    if (personId && mongoose.Types.ObjectId.isValid(personId)) {
      person = await findPersonMatchForUser(auth.userId, { personId });
    } else if (name || conv.pendingPersonConfirmation?.suggestedName) {
      person = await upsertConfirmedPerson(auth.userId, {
        name: name || conv.pendingPersonConfirmation.suggestedName,
        relationship: relationship ?? conv.pendingPersonConfirmation?.relationship ?? '',
        location: location ?? conv.pendingPersonConfirmation?.location ?? '',
        occupation: occupation ?? conv.pendingPersonConfirmation?.occupation ?? '',
        familyDetails: familyDetails ?? conv.pendingPersonConfirmation?.familyDetails ?? ''
      }, 'conversation_confirmed');
    }

    if (!person) return res.status(400).json({ error: 'Unable to resolve person identity.' });

    conv.personId = person._id;
    conv.personName = person.name;
    conv.identityConfirmed = true;
    conv.personIdentificationMethod = 'extracted_confirmed';
    if (conv.pendingPersonConfirmation) {
      conv.pendingPersonConfirmation.resolved = true;
    }
    await conv.save();

    await Memory.updateMany(
      { userId: auth.userId, sourceConversationId: conv._id },
      { $set: { personId: person._id, personName: person.name } }
    );

    const linkedMemories = await Memory.find({ userId: auth.userId, personId: person._id }).sort({ createdAt: -1 }).lean();
    res.json({
      status: 'ok',
      conversation: conv,
      person,
      memoryReminder: buildNaturalPersonReminder(person, linkedMemories)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/conversations/:conversationId
router.delete('/:conversationId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const conv = await Conversation.findOneAndDelete({ _id: req.params.conversationId, userId: auth.userId });
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    deleteDiskMediaIfLocal(conv.mediaUrl);
    await buildDailyMemoryGist(auth.patient, conv.dateKey, { forceRegenerate: true });

    res.json({ status: 'ok', deletedId: conv._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
