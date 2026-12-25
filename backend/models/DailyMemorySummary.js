const mongoose = require('mongoose');

const dailyMemorySummarySchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  dateKey: {
    type: String,
    required: true
  },
  summaryText: {
    type: String,
    required: true
  },
  highlights: {
    type: [String],
    default: []
  },
  peopleMentioned: {
    type: [String],
    default: []
  },
  personIds: {
    type: [mongoose.Schema.Types.ObjectId],
    ref: 'Person',
    default: []
  },
  placesMentioned: {
    type: [String],
    default: []
  },
  importantEvents: {
    type: [String],
    default: []
  },
  upcomingPlans: {
    type: [String],
    default: []
  },
  importantReminders: {
    type: [String],
    default: []
  },
  emotionalContext: {
    type: String,
    default: ''
  },
  mood: {
    type: String,
    default: ''
  },
  entryCount: {
    type: Number,
    default: 0
  },
  conversationCount: {
    type: Number,
    default: 0
  },
  voiceCount: {
    type: Number,
    default: 0
  },
  videoCount: {
    type: Number,
    default: 0
  },
  language: {
    type: String,
    default: 'en'
  },
  source: {
    type: String,
    enum: ['gemini', 'extractive_nlp'],
    default: 'extractive_nlp'
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
});

dailyMemorySummarySchema.index({ patientId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('DailyMemorySummary', dailyMemorySummarySchema);
