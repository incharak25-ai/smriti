const crypto = require('node:crypto');
const mongoose = require('mongoose');

const MEMORY_CATEGORIES = [
  'personal_information',             // A. Personal information
  'family_relationships',             // B. Family relationships
  'friends_and_acquaintances',        // C. Friends and acquaintances
  'important_life_events',            // D. Important life events
  'daily_activities',                 // E. Daily activities
  'medical_appointments_and_reminders', // F. Medical appointments and reminders
  'personal_preferences',             // G. Personal preferences
  'conversations',                    // H. Conversations
  'future_plans',                     // I. Future plans
  'promises_and_commitments'          // J. Promises and commitments
];

const memorySchema = new mongoose.Schema(
  {
    memoryId: {
      type: String,
      required: true,
      unique: true,
      default: () => `mem_${crypto.randomUUID()}`
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    personId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Person',
      default: null,
      index: true
    },
    personName: {
      type: String,
      default: '',
      trim: true
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: MEMORY_CATEGORIES,
      required: true,
      default: 'conversations',
      index: true
    },
    sourceConversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      default: null,
      index: true
    },
    sourceEntryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MemoryEntry',
      default: null
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.85
    },
    status: {
      type: String,
      enum: ['confirmed', 'needs_confirmation'],
      default: 'confirmed',
      index: true
    },
    isUncertain: {
      type: Boolean,
      default: false
    },
    tags: {
      type: [String],
      default: []
    },
    locations: {
      type: [String],
      default: []
    },
    language: {
      type: String,
      default: 'en'
    },
    dateKey: {
      type: String,
      required: true,
      index: true
    },
    eventDate: {
      type: Date,
      default: null
    },
    sharedWithFamily: {
      type: Boolean,
      default: false,
      index: true
    },
    sharedWithNames: {
      type: [String],
      default: []
    },
    sharedAt: {
      type: Date,
      default: null
    },
    retentionDays: {
      type: Number,
      default: null // null = configurable indefinite long-term retention
    },
    pinnedImportant: {
      type: Boolean,
      default: true
    },
    embedding: {
      type: [Number],
      default: []
    },
    correctionHistory: {
      type: [
        {
          previousContent: String,
          editedAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    }
  },
  {
    timestamps: true
  }
);

memorySchema.index({ userId: 1, category: 1, createdAt: -1 });
memorySchema.index({ userId: 1, personId: 1, createdAt: -1 });
memorySchema.index({ userId: 1, dateKey: -1, createdAt: -1 });
memorySchema.index({ userId: 1, sharedWithFamily: 1, createdAt: -1 });
memorySchema.index({ content: 'text', personName: 'text', tags: 'text', locations: 'text' });

const Memory = mongoose.model('Memory', memorySchema);
Memory.CATEGORIES = MEMORY_CATEGORIES;

module.exports = Memory;
