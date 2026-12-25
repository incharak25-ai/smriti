const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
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
      default: ''
    },
    personIdentificationMethod: {
      type: String,
      enum: [
        'user_selected',
        'contact_selected',
        'extracted_confirmed',
        'speaker_id_consented',
        'unidentified'
      ],
      default: 'unidentified'
    },
    candidatePersonName: {
      type: String,
      default: ''
    },
    identityConfirmed: {
      type: Boolean,
      default: false
    },
    recordingConsentGiven: {
      type: Boolean,
      default: true
    },
    speakerIdConsentGiven: {
      type: Boolean,
      default: false
    },
    title: {
      type: String,
      default: 'Recorded Memory',
      trim: true
    },
    mediaType: {
      type: String,
      enum: ['audio', 'video', 'text'],
      default: 'audio'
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
      enum: ['gemini', 'device_stt', 'manual', 'none'],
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
    extractedMemoryIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Memory'
      }
    ],
    pendingPersonConfirmation: {
      type: new mongoose.Schema(
        {
          suggestedName: { type: String, default: '' },
          relationship: { type: String, default: '' },
          location: { type: String, default: '' },
          occupation: { type: String, default: '' },
          familyDetails: { type: String, default: '' },
          resolved: { type: Boolean, default: false }
        },
        { _id: false }
      ),
      default: null
    },
    sharedWithFamily: {
      type: Boolean,
      default: false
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
    }
  },
  {
    timestamps: true
  }
);

conversationSchema.index({ userId: 1, dateKey: -1, recordedAt: -1 });
conversationSchema.index({ userId: 1, personId: 1, recordedAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
