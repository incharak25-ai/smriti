const mongoose = require('mongoose');

const personSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    aliases: {
      type: [String],
      default: []
    },
    relationship: {
      type: String,
      default: '',
      trim: true
    },
    location: {
      type: String,
      default: '',
      trim: true
    },
    occupation: {
      type: String,
      default: '',
      trim: true
    },
    familyDetails: {
      type: String,
      default: '',
      trim: true
    },
    preferences: {
      type: [String],
      default: []
    },
    importantFacts: {
      type: [String],
      default: []
    },
    contactPhone: {
      type: String,
      default: '',
      trim: true
    },
    photoUrl: {
      type: String,
      default: null
    },
    notes: {
      type: String,
      default: ''
    },
    confirmedByUser: {
      type: Boolean,
      default: true
    },
    identificationSource: {
      type: String,
      enum: [
        'user_selected',
        'contact_selected',
        'conversation_confirmed',
        'conversation_pending',
        'voice_consent',
        'face_recognized',
        'manual'
      ],
      default: 'manual'
    },
    voicePrintConsent: {
      type: Boolean,
      default: false
    },
    speakerLabel: {
      type: String,
      default: ''
    },
    faceEmbeddings: {
      type: [[Number]],
      default: []
    },
    faceRecognitionConsent: {
      type: Boolean,
      default: false
    },
    faceEnrolledAt: {
      type: Date,
      default: null
    },
    firstMentionedAt: {
      type: Date,
      default: Date.now
    },
    lastInteractionAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    interactionCount: {
      type: Number,
      default: 0
    },
    mergedFromIds: {
      type: [mongoose.Schema.Types.ObjectId],
      default: []
    }
  },
  {
    timestamps: true
  }
);

personSchema.index({ userId: 1, name: 1 });
personSchema.index({ userId: 1, lastInteractionAt: -1 });
personSchema.index({ userId: 1, relationship: 1 });

module.exports = mongoose.model('Person', personSchema);
