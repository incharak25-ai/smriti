const mongoose = require('mongoose');

const memoryEntrySchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  entryType: {
    type: String,
    enum: ['voice', 'video', 'text'],
    default: 'voice',
    required: true
  },
  title: {
    type: String,
    default: 'Daily Memory'
  },
  transcript: {
    type: String,
    default: ''
  },
  aiSummary: {
    type: String,
    default: ''
  },
  transcriptionSource: {
    type: String,
    enum: ['gemini', 'browser_speech', 'manual', 'none'],
    default: 'manual'
  },
  language: {
    type: String,
    default: 'en'
  },
  mood: {
    type: String,
    default: ''
  },
  activities: {
    type: [String],
    default: []
  },
  tags: {
    type: [String],
    default: []
  },
  peopleMentioned: {
    type: [String],
    default: []
  },
  placesMentioned: {
    type: [String],
    default: []
  },
  mediaUrl: {
    type: String,
    default: null
  },
  mediaMimeType: {
    type: String,
    default: null
  },
  durationSeconds: {
    type: Number,
    default: 0
  },
  dateKey: {
    type: String,
    required: true,
    index: true
  },
  recordedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  aiHighlight: {
    type: String,
    default: ''
  },
  sharedWithFamily: {
    type: Boolean,
    default: false,
    index: true
  },
  sharedAt: {
    type: Date,
    default: null
  },
  sharedWithNames: {
    type: [String],
    default: []
  },
  isDemoSeed: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

memoryEntrySchema.index({ patientId: 1, dateKey: -1, recordedAt: -1 });
memoryEntrySchema.index({ patientId: 1, sharedWithFamily: 1, dateKey: -1 });

module.exports = mongoose.model('MemoryEntry', memoryEntrySchema);
