const express = require('express');
const router = express.Router();
const { authenticateAny, resolveAuthorizedPatient } = require('../middleware/auth');
const { askSaathiGrounded } = require('../services/memoryRetrievalService');

// POST /api/saathi/ask - Grounded Ask Saathi memory retrieval & response generation
router.post('/ask', authenticateAny, async (req, res) => {
  try {
    const auth = await resolveAuthorizedPatient(req, req.body?.userId || req.body?.patientId);
    if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

    const queryText = String(req.body?.question || req.body?.message || '').trim();
    if (!queryText) {
      return res.status(400).json({ error: 'Please ask a question for Saathi.' });
    }

    const result = await askSaathiGrounded({
      patient: auth.patient,
      query: queryText,
      history: req.body?.history || [],
      language: req.body?.language || req.body?.lang || null,
      clientDateKey: req.body?.clientDate || null,
      sharedOnly: auth.sharedOnly || req.body?.scope === 'family'
    });

    res.json({
      status: 'ok',
      ...result
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
