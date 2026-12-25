const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticateAny, resolveAuthorizedPatient } = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Memory = require('../models/Memory');
const {
  createPerson,
  updatePerson,
  searchPersons,
  getPersonDetailsWithHistory,
  deletePerson,
  mergePersons,
  upsertConfirmedPerson,
  buildNaturalPersonReminder,
  sanitizePersonForClient,
  enrollPersonFace,
  revokePersonFaceData,
  findBestFaceMatchForUser
} = require('../services/personIdentificationService');

// GET /api/persons - List & search Person profiles for authenticated user
router.get('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const people = await searchPersons(auth.userId, req.query.q || '');
    res.json({
      status: 'ok',
      persons: people,
      count: people.length
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/persons - Add a new Person Memory Profile
router.post('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const person = await createPerson(auth.userId, req.body || {});
    res.status(201).json({
      status: 'ok',
      person: sanitizePersonForClient(person),
      memoryReminder: buildNaturalPersonReminder(person, [])
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/persons/recognize-face - Match an on-device face embedding strictly within userId scope
router.post('/recognize-face', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const { embedding, threshold, candidateThreshold } = req.body || {};
    const parsedThreshold = threshold !== undefined ? Number(threshold) : 0.68;
    const parsedCandidateThreshold = candidateThreshold !== undefined ? Number(candidateThreshold) : 0.55;

    const result = await findBestFaceMatchForUser(auth.userId, embedding, {
      threshold: Number.isFinite(parsedThreshold) ? parsedThreshold : 0.68,
      candidateThreshold: Number.isFinite(parsedCandidateThreshold) ? parsedCandidateThreshold : 0.55
    });

    res.json({
      status: 'ok',
      ...result
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/persons/:personId/enroll-face - Enroll a consented face embedding onto an existing Person profile
router.post('/:personId/enroll-face', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const consent = req.body?.faceRecognitionConsent === true || req.body?.consent === true;
    const updated = await enrollPersonFace(auth.userId, req.params.personId, req.body?.embedding, { consent });
    if (!updated) return res.status(404).json({ error: 'Person profile not found.' });

    const details = await getPersonDetailsWithHistory(auth.userId, updated._id);
    res.json({
      status: 'ok',
      ...details
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/persons/:personId/face - Revoke consent and wipe enrolled face embeddings
router.delete('/:personId/face', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const updated = await revokePersonFaceData(auth.userId, req.params.personId);
    if (!updated) return res.status(404).json({ error: 'Person profile not found.' });

    res.json({
      status: 'ok',
      person: sanitizePersonForClient(updated)
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/persons/merge - Merge duplicate Person profiles for this user
router.post('/merge', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const { primaryPersonId, duplicatePersonId } = req.body || {};
    if (!primaryPersonId || !duplicatePersonId) {
      return res.status(400).json({ error: 'primaryPersonId and duplicatePersonId are required.' });
    }

    const merged = await mergePersons(auth.userId, primaryPersonId, duplicatePersonId);
    const details = await getPersonDetailsWithHistory(auth.userId, merged._id);
    res.json({
      status: 'ok',
      ...details
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/persons/confirm-identity - Explicitly confirm an uncertain person extraction
router.post('/confirm-identity', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const {
      conversationId,
      personId,
      name,
      relationship,
      location,
      occupation,
      familyDetails
    } = req.body || {};

    let person = null;
    if (personId && mongoose.Types.ObjectId.isValid(personId)) {
      person = await updatePerson(auth.userId, personId, { confirmedByUser: true });
    } else if (name && String(name).trim()) {
      person = await upsertConfirmedPerson(
        auth.userId,
        { name, relationship, location, occupation, familyDetails },
        'conversation_confirmed'
      );
    } else {
      return res.status(400).json({ error: 'personId or name is required to confirm identity.' });
    }

    if (!person) {
      return res.status(404).json({ error: 'Person profile not found.' });
    }

    if (conversationId && mongoose.Types.ObjectId.isValid(conversationId)) {
      const conv = await Conversation.findOne({ _id: conversationId, userId: auth.userId });
      if (conv) {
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
      }
    }

    const details = await getPersonDetailsWithHistory(auth.userId, person._id);
    res.json({ status: 'ok', ...details });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/persons/:personId - Get Person Profile, Memory History, Interactions & Natural Reminder
router.get('/:personId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    if (!mongoose.Types.ObjectId.isValid(req.params.personId)) {
      return res.status(400).json({ error: 'Invalid personId format.' });
    }

    const details = await getPersonDetailsWithHistory(auth.userId, req.params.personId, {
      sharedOnly: auth.sharedOnly
    });
    if (!details) return res.status(404).json({ error: 'Person profile not found.' });

    res.json({ status: 'ok', ...details });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/persons/:personId - Edit a Person profile
router.patch('/:personId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const updated = await updatePerson(auth.userId, req.params.personId, req.body || {});
    if (!updated) return res.status(404).json({ error: 'Person profile not found.' });

    const details = await getPersonDetailsWithHistory(auth.userId, updated._id);
    res.json({ status: 'ok', ...details });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/persons/:personId - Delete a Person profile
router.delete('/:personId', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const deleteAssociatedMemories = req.query.deleteMemories === 'true';
    const deleted = await deletePerson(auth.userId, req.params.personId, { deleteAssociatedMemories });
    if (!deleted) return res.status(404).json({ error: 'Person profile not found.' });

    res.json({ status: 'ok', deletedId: deleted._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
