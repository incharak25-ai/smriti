const express = require('express');
const router = express.Router();
const { authenticateAny, resolveAuthorizedPatient } = require('../middleware/auth');
const {
  buildDailyMemoryGist,
  getDailyAndWeeklyOverview
} = require('../services/summarizationService');
const { formatDateKey } = require('../services/memoryService');

// GET /api/summaries - Today's summary, yesterday's summary, weekly overview & timeline summaries
router.get('/', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const overview = await getDailyAndWeeklyOverview(auth.patient, {
      clientDateKey: req.query.clientDate || null,
      language: req.query.lang || 'en',
      sharedOnly: auth.sharedOnly || req.query.scope === 'family'
    });

    res.json({ status: 'ok', ...overview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/summaries/generate - Generate or refresh Daily Memory Gist for a specific dateKey
router.post('/generate', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId, { requireOwner: true });
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const targetDate = formatDateKey(req.body?.dateKey || req.body?.clientDate || new Date());
    const summary = await buildDailyMemoryGist(auth.patient, targetDate, {
      language: req.body?.language || req.body?.lang || 'en',
      forceRegenerate: true
    });

    if (!summary) {
      return res.status(404).json({ error: `No memories or conversations recorded on ${targetDate} to summarize.` });
    }

    res.json({ status: 'ok', summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/summaries/:dateKey - Get summary for a specific date
router.get('/:dateKey', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.query.userId || req.query.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const targetDate = formatDateKey(req.params.dateKey);
    const summary = await buildDailyMemoryGist(auth.patient, targetDate, {
      language: req.query.lang || 'en',
      forceRegenerate: req.query.refresh === 'true',
      sharedOnly: auth.sharedOnly || req.query.scope === 'family'
    });

    if (!summary) {
      return res.status(404).json({ error: `No daily memory summary recorded for ${targetDate}.` });
    }

    res.json({ status: 'ok', summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
