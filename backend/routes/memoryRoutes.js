const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const MemoryEntry = require('../models/MemoryEntry');
const DailyMemorySummary = require('../models/DailyMemorySummary');
const MemoryBankPhoto = require('../models/MemoryBankPhoto');
const Patient = require('../models/patient');
const Caregiver = require('../models/Caregiver');
const { JWT_SECRET, optionalAuth } = require('../middleware/auth');
const {
  TIMEZONE,
  formatDateKey,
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
} = require('../services/memoryService');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads', 'memories');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MIME_EXT_MAP = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'video/webm': 'webm',
  'video/webm;codecs=vp8,opus': 'webm',
  'video/webm;codecs=vp9,opus': 'webm',
  'video/mp4': 'mp4',
  'video/ogg': 'ogv'
};

function isDemoPatient(patient) {
  if (!patient) return false;
  return patient.isDemoSeed === true ||
    ['Ramesh Sharma', 'Meera Baruah', 'Biren Das'].includes(patient.name);
}

function caregiverHasAccessToPatient(caregiver, patient) {
  if (!caregiver || !patient) return false;
  const isDirectOwner = patient.caregiverId && patient.caregiverId.toString() === caregiver._id.toString();
  const isInAssignedList = caregiver.patientIds && caregiver.patientIds.some(pid => pid.toString() === patient._id.toString());
  return isDirectOwner || isInAssignedList;
}

/**
 * Enforces strict per-patient memory isolation and family/caregiver sharing rules.
 * - Patient token: must match target patientId (else 403).
 * - Caregiver token: must be assigned to patient (else 403), and read-only shared memories only unless allowCaregiverRead.
 * - Unauthenticated: allowed ONLY for public demo patients; returns 401 for private patients.
 */
function authorizeMemoryAccess(req, patient, { requirePatientOwner = false, allowCaregiverRead = false } = {}) {
  if (!patient) return { ok: false, status: 404, error: 'Patient not found' };

  if (req.patient) {
    if (req.patient._id.toString() !== patient._id.toString()) {
      return { ok: false, status: 403, error: 'Forbidden: You cannot access another patient’s private memory bank.' };
    }
    return { ok: true, role: 'patient' };
  }

  if (req.caregiver) {
    if (!caregiverHasAccessToPatient(req.caregiver, patient)) {
      return { ok: false, status: 403, error: 'Forbidden: You are not assigned to this patient.' };
    }
    if (requirePatientOwner || !allowCaregiverRead) {
      return { ok: false, status: 403, error: 'Forbidden: Private patient memories can only be managed by the patient.' };
    }
    return { ok: true, role: 'caregiver', sharedOnly: true };
  }

  // Unauthenticated request: permit ONLY public demo patients
  if (isDemoPatient(patient)) {
    return { ok: true, role: 'demo' };
  }

  return { ok: false, status: 401, error: 'Authentication required to access private memories.' };
}

function getExtensionFromMime(mimeType = '') {
  const clean = String(mimeType).toLowerCase().split(';')[0].trim();
  return MIME_EXT_MAP[String(mimeType).toLowerCase().trim()] || MIME_EXT_MAP[clean] || 'webm';
}

function saveBase64MediaToDisk(patientId, mediaData, mimeType) {
  if (!mediaData || typeof mediaData !== 'string') return null;
  const base64Body = mediaData.includes(',') ? mediaData.split(',')[1] : mediaData;
  if (!base64Body || base64Body.length < 32) return null;

  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer || buffer.length < 16) return null;

  const ext = getExtensionFromMime(mimeType);
  const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const safePatientId = String(patientId).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${safePatientId}_${uniqueSuffix}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, buffer);
  return {
    filename,
    mediaUrl: `/api/memories/media/${filename}`,
    sizeBytes: buffer.length
  };
}

function deleteDiskMediaIfLocal(mediaUrl) {
  if (!mediaUrl || typeof mediaUrl !== 'string') return;
  if (!mediaUrl.startsWith('/api/memories/media/')) return;
  const cleanUrl = mediaUrl.split('?')[0];
  const filename = path.basename(cleanUrl);
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (e) {
      console.warn('[MemoryRoutes] Could not unlink media file:', e.message);
    }
  }
}

const { getGeminiConfigStatus } = require('../services/geminiService');

// 0. Health & Gemini/Storage Config Status (never exposes API key)
router.get('/config-status', (req, res) => {
  const geminiStatus = getGeminiConfigStatus();
  res.json({
    geminiConfigured: geminiStatus.configured,
    gemini: geminiStatus,
    timezone: TIMEZONE,
    storageMode: 'persistent_local_disk_and_mongodb'
  });
});

// 1. Stream/serve recorded audio & video media safely with per-patient & sharing enforcement
router.get('/media/:filename', async (req, res) => {
  try {
    const safeName = path.basename((req.params.filename || '').split('?')[0]);
    if (!safeName || safeName.includes('..')) {
      return res.status(400).json({ error: 'Invalid media filename' });
    }
    const fullPath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Media file not found' });
    }

    const mediaPath = `/api/memories/media/${safeName}`;
    const entry = await MemoryEntry.findOne({ mediaUrl: mediaPath }).lean();
    if (!entry) {
      return res.status(404).json({ error: 'Media record not found' });
    }

    const ownerPatient = await Patient.findById(entry.patientId).lean();
    if (!ownerPatient) {
      return res.status(404).json({ error: 'Patient owner not found' });
    }

    // Check Bearer header or ?token= query param
    const authHeader = req.headers.authorization;
    const rawToken = (authHeader && authHeader.startsWith('Bearer '))
      ? authHeader.split(' ')[1]
      : (req.query.token || '');

    let decoded = null;
    if (rawToken && !rawToken.startsWith('mock.jwt.')) {
      try {
        decoded = jwt.verify(rawToken, JWT_SECRET);
      } catch (e) {
        return res.status(401).json({ error: 'Invalid or expired media access token' });
      }
    }

    if (decoded) {
      if (decoded.type === 'patient' || decoded.patientId) {
        const tokenPatId = String(decoded.patientId || decoded.id);
        if (tokenPatId !== ownerPatient._id.toString()) {
          return res.status(403).json({ error: 'Forbidden: You cannot access another patient’s media.' });
        }
      } else if (decoded.id) {
        const caregiver = await Caregiver.findById(decoded.id);
        if (!caregiver || !caregiverHasAccessToPatient(caregiver, ownerPatient)) {
          return res.status(403).json({ error: 'Forbidden: Caregiver not authorized for this patient.' });
        }
        if (!entry.sharedWithFamily) {
          return res.status(403).json({ error: 'Forbidden: This private recording has not been shared with family/caregivers.' });
        }
      }
    } else {
      // Unauthenticated / demo token: permit ONLY demo patient, and enforce sharedWithFamily if ?scope=family
      if (!isDemoPatient(ownerPatient)) {
        return res.status(401).json({ error: 'Authentication required to stream private patient media.' });
      }
      if (req.query.scope === 'family' && !entry.sharedWithFamily) {
        return res.status(403).json({ error: 'Forbidden: Private memory is not shared with family.' });
      }
    }

    const ext = path.extname(safeName).toLowerCase();
    if (ext === '.mp4') res.type('video/mp4');
    else if (ext === '.m4a') res.type('audio/mp4');
    else if (ext === '.mp3') res.type('audio/mpeg');
    else if (ext === '.wav') res.type('audio/wav');
    else if (ext === '.ogg') res.type('audio/ogg');
    else res.type('video/webm');

    res.sendFile(fullPath);
  } catch (err) {
    console.error('[MemoryRoutes] media serve error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 2. Get Yesterday's Memory Greeting: GET /api/memories/:patientId/yesterday-greeting
router.get('/:patientId/yesterday-greeting', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { allowCaregiverRead: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const greeting = await getYesterdayMemoryGreeting(patient, {
      clientDateKey: req.query.clientDate || null,
      lang: req.query.lang || 'en'
    });
    res.json(greeting);
  } catch (err) {
    console.error('[MemoryRoutes] yesterday-greeting error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 3. Get Shared Memories Only (for Family & Caregiver Portals): GET /api/memories/:patientId/shared
router.get('/:patientId/shared', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { allowCaregiverRead: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const todayKey = req.query.clientDate ? formatDateKey(req.query.clientDate) : formatDateKey(new Date());
    await ensureDemoMemoriesSeeded(patient, todayKey);

    const [sharedEntries, privateCount] = await Promise.all([
      MemoryEntry.find({ patientId: patient._id, sharedWithFamily: true })
        .sort({ dateKey: -1, recordedAt: -1 })
        .lean(),
      MemoryEntry.countDocuments({ patientId: patient._id, sharedWithFamily: { $ne: true } })
    ]);

    // Build shared-only daily summaries per dateKey present in sharedEntries
    const dateKeys = Array.from(new Set(sharedEntries.map(e => e.dateKey)));
    const sharedSummaries = [];
    for (const dk of dateKeys) {
      const sum = await generateDailySummaryForDate(patient, dk, req.query.lang || 'en', true, { sharedOnly: true });
      if (sum) sharedSummaries.push(sum);
    }

    res.json({
      sharedEntries: sharedEntries.map(e => ({
        ...e,
        dateLabel: formatHumanDateLabel(e.dateKey, todayKey)
      })),
      sharedSummaries,
      privateCount,
      sharedCount: sharedEntries.length
    });
  } catch (err) {
    console.error('[MemoryRoutes] shared memories error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 4. Personal Memory Timeline: GET /api/memories/:patientId/timeline
router.get('/:patientId/timeline', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { allowCaregiverRead: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const clientDate = req.query.clientDate || null;
    const todayKey = clientDate ? formatDateKey(clientDate) : formatDateKey(new Date());
    await ensureDemoMemoriesSeeded(patient, todayKey);

    const { type, q, mood, scope } = req.query;
    const query = { patientId: patient._id };

    // Caregivers or ?scope=family ONLY ever see explicitly shared memories
    const sharedOnly = auth.sharedOnly || scope === 'family';
    if (sharedOnly) {
      query.sharedWithFamily = true;
    }

    if (type && type !== 'all' && ['voice', 'video', 'text'].includes(type)) {
      query.entryType = type;
    }
    if (mood && mood !== 'all') {
      query.mood = new RegExp(`^${mood.trim()}$`, 'i');
    }

    let entries = await MemoryEntry.find(query).sort({ dateKey: -1, recordedAt: -1 }).lean();

    if (q && q.trim().length > 0) {
      const needle = q.trim().toLowerCase();
      entries = entries.filter(e => {
        const hay = [
          e.title,
          e.transcript,
          e.aiSummary,
          e.mood,
          e.dateKey,
          ...(e.activities || []),
          ...(e.peopleMentioned || []),
          ...(e.placesMentioned || []),
          ...(e.tags || [])
        ].join(' ').toLowerCase();
        return hay.includes(needle);
      });
    }

    const summaryByDate = {};
    if (sharedOnly) {
      const sharedDateKeys = Array.from(new Set(entries.map(e => e.dateKey)));
      for (const dk of sharedDateKeys) {
        const s = await generateDailySummaryForDate(patient, dk, req.query.lang || 'en', true, { sharedOnly: true });
        if (s) summaryByDate[dk] = s;
      }
    } else {
      const summaries = await DailyMemorySummary.find({ patientId: patient._id })
        .sort({ dateKey: -1 })
        .lean();
      summaries.forEach(s => {
        summaryByDate[s.dateKey] = s;
      });
    }

    // Group entries chronologically by dateKey
    const dayMap = new Map();
    for (const entry of entries) {
      const dk = entry.dateKey || formatDateKey(entry.recordedAt || entry.createdAt);
      if (!dayMap.has(dk)) {
        dayMap.set(dk, {
          dateKey: dk,
          dateLabel: formatHumanDateLabel(dk, todayKey),
          summary: summaryByDate[dk] || null,
          entries: []
        });
      }
      dayMap.get(dk).entries.push(entry);
    }

    const timelineDays = Array.from(dayMap.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));

    const statsQuery = sharedOnly ? { patientId: patient._id, sharedWithFamily: true } : { patientId: patient._id };
    const allEntries = (type || q || mood)
      ? await MemoryEntry.find(statsQuery).select('entryType durationSeconds dateKey sharedWithFamily').lean()
      : entries;

    const uniqueDays = new Set(allEntries.map(e => e.dateKey));
    const stats = {
      totalEntries: allEntries.length,
      voiceCount: allEntries.filter(e => e.entryType === 'voice').length,
      videoCount: allEntries.filter(e => e.entryType === 'video').length,
      textCount: allEntries.filter(e => e.entryType === 'text').length,
      sharedCount: allEntries.filter(e => e.sharedWithFamily).length,
      totalDays: uniqueDays.size,
      totalSummaries: Object.keys(summaryByDate).length
    };

    res.json({
      timelineDays,
      entries,
      summaries: Object.values(summaryByDate),
      stats,
      todayKey,
      timezone: TIMEZONE
    });
  } catch (err) {
    console.error('[MemoryRoutes] timeline error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 5. Transcribe Audio / Video Recording: POST /api/memories/:patientId/transcribe
router.post('/:patientId/transcribe', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const { mediaData, audioData, mimeType, language, existingTranscript } = req.body || {};
    const payloadData = mediaData || audioData || null;
    const cleanExisting = typeof existingTranscript === 'string' ? existingTranscript.trim() : '';

    if (!payloadData && !cleanExisting) {
      return res.status(400).json({
        error: 'No audio recording or speech transcript was provided for transcription.'
      });
    }

    const result = await transcribeMemoryMedia({
      base64Data: payloadData,
      mimeType: mimeType || 'audio/webm',
      language: language || patient.preferredLanguage || patient.language || 'en',
      existingTranscript: cleanExisting
    });

    if (result.source === 'invalid_audio') {
      return res.status(400).json({
        error: result.message || 'Recorded audio is empty or invalid.',
        ...result
      });
    }

    if (result.source === 'gemini_error' && !result.transcript) {
      return res.status(502).json({
        error: result.message || 'AI transcription provider failed. Please try again or edit the transcript manually.',
        ...result
      });
    }

    res.json(result);
  } catch (err) {
    console.error('[MemoryRoutes] transcribe error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 6. Create New Voice / Video / Text Diary Entry: POST /api/memories/:patientId/entries
router.post('/:patientId/entries', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const {
      entryType = 'voice',
      title,
      transcript = '',
      transcriptionSource = 'manual',
      language = 'en',
      mood = '',
      tags = [],
      mediaData = null,
      mediaMimeType = null,
      durationSeconds = 0,
      dateKey,
      clientDate,
      sharedWithFamily = false,
      sharedWithNames = []
    } = req.body;

    if (!['voice', 'video', 'text'].includes(entryType)) {
      return res.status(400).json({ error: 'Invalid entryType. Must be voice, video, or text.' });
    }

    let finalTranscript = (transcript || '').trim();
    let finalTranscriptionSource = transcriptionSource;

    if (!finalTranscript && !mediaData) {
      return res.status(400).json({ error: 'Please record audio/video or provide text for your memory entry.' });
    }

    // Attempt backend Gemini transcription if media was recorded without browser STT text
    if (!finalTranscript && mediaData) {
      const sttResult = await transcribeMemoryMedia({
        base64Data: mediaData,
        mimeType: mediaMimeType || (entryType === 'video' ? 'video/webm' : 'audio/webm'),
        language: language || patient.preferredLanguage || 'en'
      });
      if (sttResult.transcript) {
        finalTranscript = sttResult.transcript;
        finalTranscriptionSource = sttResult.source === 'gemini' ? 'gemini' : 'none';
      } else {
        finalTranscriptionSource = 'none';
      }
    }

    // Save media file to persistent local disk directory
    let savedMedia = null;
    if (mediaData) {
      savedMedia = saveBase64MediaToDisk(
        patient._id,
        mediaData,
        mediaMimeType || (entryType === 'video' ? 'video/webm' : 'audio/webm')
      );
    }

    let knownPeople = [];
    if (patient.primaryCaregiver) knownPeople.push(patient.primaryCaregiver);
    try {
      const photos = await MemoryBankPhoto.find({ patientId: patient._id }).select('taggedName').lean();
      photos.forEach(p => { if (p.taggedName) knownPeople.push(p.taggedName); });
    } catch (e) {}

    const combinedForEntities = `${title || ''}. ${finalTranscript}`;
    const extracted = extractEntitiesFromText(combinedForEntities, knownPeople, patient.location || '');
    // Mood is recorded ONLY if explicitly provided by user or explicitly expressed in text
    const resolvedMood = (mood && mood.trim()) ? mood.trim() : detectExplicitMoodFromText(combinedForEntities);
    const mergedTags = Array.from(new Set([...(Array.isArray(tags) ? tags : []), ...extracted.tags])).slice(0, 8);

    const targetDateKey = formatDateKey(dateKey || clientDate || new Date());
    const now = new Date();
    const istTimeLabel = now.toLocaleTimeString('en-IN', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' });
    const defaultTitle = entryType === 'video'
      ? `Video Diary (${istTimeLabel})`
      : entryType === 'voice'
        ? `Voice Memory (${istTimeLabel})`
        : `Daily Note (${istTimeLabel})`;

    const aiHighlight = finalTranscript
      ? (finalTranscript.split(/(?<=[.!?।])\s+/)[0] || finalTranscript).slice(0, 140)
      : (title || defaultTitle);

    const isShared = Boolean(sharedWithFamily);

    const entry = new MemoryEntry({
      patientId: patient._id,
      entryType,
      title: (title && title.trim()) ? title.trim() : defaultTitle,
      transcript: finalTranscript,
      aiSummary: '',
      transcriptionSource: finalTranscript ? (finalTranscriptionSource || 'manual') : 'none',
      language: normalizeLangCode(language || patient.preferredLanguage || patient.language),
      mood: resolvedMood,
      activities: extracted.activities,
      tags: mergedTags,
      peopleMentioned: extracted.people,
      placesMentioned: extracted.places,
      mediaUrl: savedMedia ? savedMedia.mediaUrl : null,
      mediaMimeType: savedMedia ? (mediaMimeType || (entryType === 'video' ? 'video/webm' : 'audio/webm')) : null,
      durationSeconds: Number.isFinite(Number(durationSeconds)) ? Math.max(0, Math.round(Number(durationSeconds))) : 0,
      dateKey: targetDateKey,
      recordedAt: now,
      aiHighlight,
      sharedWithFamily: isShared,
      sharedAt: isShared ? now : null,
      sharedWithNames: isShared && Array.isArray(sharedWithNames) ? sharedWithNames : [],
      isDemoSeed: false
    });

    const entryHighlights = buildConciseHighlights([entry]);
    entry.aiSummary = entryHighlights.join('; ') || aiHighlight;

    await entry.save();

    // Generate or refresh the AI daily summary for that date
    const summary = await generateDailySummaryForDate(patient, targetDateKey, language || 'en', true);

    res.status(201).json({
      entry,
      summary
    });
  } catch (err) {
    console.error('[MemoryRoutes] create entry error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 7. Toggle Explicit Family Sharing Permission: PATCH /api/memories/:patientId/entries/:entryId/share
router.patch('/:patientId/entries/:entryId/share', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const entry = await MemoryEntry.findOne({ _id: req.params.entryId, patientId: patient._id });
    if (!entry) return res.status(404).json({ error: 'Memory entry not found' });

    const nextShared = typeof req.body.sharedWithFamily === 'boolean'
      ? req.body.sharedWithFamily
      : !entry.sharedWithFamily;

    entry.sharedWithFamily = nextShared;
    entry.sharedAt = nextShared ? new Date() : null;
    if (nextShared && Array.isArray(req.body.sharedWithNames)) {
      entry.sharedWithNames = req.body.sharedWithNames;
    } else if (!nextShared) {
      entry.sharedWithNames = [];
    }

    await entry.save();
    res.json({
      status: 'ok',
      entry,
      message: nextShared
        ? 'Memory shared with family & caregivers.'
        : 'Sharing revoked. This memory is now private.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Update an Entry (edit transcript/title/mood): PATCH /api/memories/:patientId/entries/:entryId
router.patch('/:patientId/entries/:entryId', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const entry = await MemoryEntry.findOne({ _id: req.params.entryId, patientId: patient._id });
    if (!entry) return res.status(404).json({ error: 'Memory entry not found' });

    const { title, transcript, mood, tags, language } = req.body;
    if (typeof title === 'string' && title.trim()) entry.title = title.trim();
    if (typeof transcript === 'string') {
      entry.transcript = transcript.trim();
      if (entry.transcript) {
        entry.aiHighlight = (entry.transcript.split(/(?<=[.!?।])\s+/)[0] || entry.transcript).slice(0, 140);
        entry.aiSummary = buildConciseHighlights([entry]).join('; ') || entry.aiHighlight;
        if (entry.transcriptionSource === 'none') entry.transcriptionSource = 'manual';
      }
    }
    if (typeof mood === 'string') entry.mood = mood.trim();
    if (Array.isArray(tags)) entry.tags = tags;

    const extracted = extractEntitiesFromText(`${entry.title}. ${entry.transcript}`, [patient.primaryCaregiver].filter(Boolean), patient.location || '');
    entry.peopleMentioned = extracted.people;
    entry.placesMentioned = extracted.places;
    entry.activities = extracted.activities;

    await entry.save();
    const summary = await generateDailySummaryForDate(patient, entry.dateKey, language || entry.language || 'en', true);

    res.json({ entry, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Delete an Entry (deletes BOTH MongoDB record and associated local disk media file): DELETE /api/memories/:patientId/entries/:entryId
router.delete('/:patientId/entries/:entryId', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const entry = await MemoryEntry.findOneAndDelete({ _id: req.params.entryId, patientId: patient._id });
    if (!entry) return res.status(404).json({ error: 'Memory entry not found' });

    deleteDiskMediaIfLocal(entry.mediaUrl);
    const summary = await generateDailySummaryForDate(patient, entry.dateKey, req.query.lang || entry.language || 'en', true);

    res.json({ status: 'ok', deletedId: entry._id, deletedMediaUrl: entry.mediaUrl, dateKey: entry.dateKey, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. List Daily Summaries: GET /api/memories/:patientId/summaries
router.get('/:patientId/summaries', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { allowCaregiverRead: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    await ensureDemoMemoriesSeeded(patient, req.query.clientDate || null);
    if (auth.sharedOnly) {
      const sharedEntries = await MemoryEntry.find({ patientId: patient._id, sharedWithFamily: true }).select('dateKey').lean();
      const dks = Array.from(new Set(sharedEntries.map(e => e.dateKey)));
      const sharedSums = [];
      for (const dk of dks) {
        const s = await generateDailySummaryForDate(patient, dk, req.query.lang || 'en', true, { sharedOnly: true });
        if (s) sharedSums.push(s);
      }
      return res.json(sharedSums);
    }

    const summaries = await DailyMemorySummary.find({ patientId: patient._id }).sort({ dateKey: -1 }).lean();
    res.json(summaries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Generate or Refresh Daily Summary: POST /api/memories/:patientId/summaries/generate
router.post('/:patientId/summaries/generate', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { requirePatientOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const targetDateKey = formatDateKey(req.body.dateKey || req.body.clientDate || new Date());
    const lang = req.body.language || req.body.lang || 'en';
    const summary = await generateDailySummaryForDate(patient, targetDateKey, lang, true);

    if (!summary) {
      return res.status(404).json({ error: `No diary entries found on ${targetDateKey} to summarize.` });
    }
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Ask Saathi – Conversational Memory Retrieval: POST /api/memories/:patientId/ask-saathi
router.post('/:patientId/ask-saathi', optionalAuth, async (req, res) => {
  try {
    const patient = await resolvePatientDoc(req.params.patientId);
    const auth = authorizeMemoryAccess(req, patient, { allowCaregiverRead: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const { question, message, history = [], language, lang, clientDate } = req.body;
    const queryText = (question || message || '').trim();
    if (!queryText) {
      return res.status(400).json({ error: 'Please ask a question or share a memory prompt.' });
    }

    const result = await askSaathiMemories(patient, queryText, history, {
      lang: language || lang || null,
      clientDateKey: clientDate || null,
      sharedOnly: Boolean(auth.sharedOnly)
    });

    res.json({
      status: 'ok',
      ...result
    });
  } catch (err) {
    console.error('[MemoryRoutes] ask-saathi error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
