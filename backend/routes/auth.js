const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Patient = require('../models/patient');
const Caregiver = require('../models/Caregiver');
const { JWT_SECRET, authenticateAny, rateLimitLogin } = require('../middleware/auth');

/**
 * POST /api/auth/patient/signup
 * Allows creating an elderly user account with PIN & phone number.
 */
router.post('/patient/signup', rateLimitLogin, async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      phoneNumber,
      pin,
      language = 'English',
      preferredLanguage = 'en',
      location = ''
    } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Name is required (at least 2 characters).' });
    }
    if (!pin || String(pin).trim().length < 4) {
      return res.status(400).json({ error: 'A 4-digit PIN is required.' });
    }

    const cleanPhone = String(phoneNumber || `${Date.now()}`).replace(/\D/g, '');
    const hashedPin = await bcrypt.hash(String(pin).trim(), 10);

    const patient = new Patient({
      name: name.trim(),
      age: Number(age) || 70,
      gender: gender || 'Senior',
      phoneNumber: cleanPhone,
      pin: hashedPin,
      language,
      preferredLanguage,
      location,
      isDemoSeed: false
    });

    await patient.save();

    const token = jwt.sign(
      { id: patient._id, patientId: patient._id, name: patient.name, type: 'patient' },
      JWT_SECRET,
      { expiresIn: '365d' }
    );

    res.status(201).json({
      status: 'ok',
      token,
      patient
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/patient/login
 */
router.post('/patient/login', rateLimitLogin, async (req, res) => {
  try {
    const { name, pin, phoneNumber, age } = req.body || {};
    if (!pin || String(pin).trim().length < 4) {
      return res.status(400).json({ error: 'A 4-digit PIN is required.' });
    }

    const query = {};
    if (name && String(name).trim()) query.name = String(name).trim();
    if (phoneNumber && String(phoneNumber).trim()) {
      query.phoneNumber = String(phoneNumber).replace(/\D/g, '');
    }
    if (!query.name && !query.phoneNumber) {
      return res.status(400).json({ error: 'Name or phone number is required.' });
    }

    const candidates = await Patient.find(query);
    let matched = null;
    const pinStr = String(pin).trim();
    for (const c of candidates) {
      let valid = false;
      if (c.pin && (c.pin.startsWith('$2a$') || c.pin.startsWith('$2b$'))) {
        valid = await bcrypt.compare(pinStr, c.pin);
      } else if (c.pin) {
        valid = String(c.pin).trim() === pinStr;
      }
      if (valid) {
        if (age && c.age && parseInt(c.age, 10) === parseInt(age, 10)) {
          matched = c;
          break;
        }
        if (!matched) matched = c;
      }
    }

    if (!matched) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign(
      { id: matched._id, patientId: matched._id, name: matched.name, type: 'patient' },
      JWT_SECRET,
      { expiresIn: '365d' }
    );

    res.json({ status: 'ok', token, patient: matched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticateAny, async (req, res) => {
  if (req.patient) {
    return res.json({ type: 'patient', user: req.patient });
  }
  if (req.caregiver) {
    const cg = await Caregiver.findById(req.caregiver._id).populate('patientIds');
    return res.json({ type: 'caregiver', user: cg });
  }
  res.status(401).json({ error: 'Unauthorized' });
});

/**
 * PATCH /api/auth/preferences
 * Updates privacy consent settings, language, and configurable long-term retention for authenticated patient.
 */
router.patch('/preferences', authenticateAny, async (req, res) => {
  try {
    if (!req.patient) {
      return res.status(403).json({ error: 'Only patient users can update personal memory preferences.' });
    }

    const { preferredLanguage, language, retentionDays, speakerIdConsent } = req.body || {};
    const updates = {};
    if (preferredLanguage !== undefined) updates.preferredLanguage = String(preferredLanguage).trim();
    if (language !== undefined) updates.language = String(language).trim();
    if (retentionDays !== undefined) {
      updates.retentionDays = retentionDays === null ? null : Math.max(1, Number(retentionDays));
    }
    if (speakerIdConsent !== undefined) updates.speakerIdConsent = Boolean(speakerIdConsent);

    const updated = await Patient.findByIdAndUpdate(
      req.patient._id,
      { $set: updates },
      { new: true }
    );

    res.json({ status: 'ok', patient: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
