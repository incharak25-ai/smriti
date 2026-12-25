const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { transcribeMemoryMedia } = require('./memoryService');
const { getTranslatedSpeech, getSynthesizedSpeech } = require('./translationService');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads', 'memories');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MIME_EXT_MAP = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'video/webm': 'webm',
  'video/webm;codecs=vp8,opus': 'webm',
  'video/webm;codecs=vp9,opus': 'webm',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv'
};

function getExtensionFromMime(mimeType = '') {
  const raw = String(mimeType || '').toLowerCase().trim();
  const clean = raw.split(';')[0].trim();
  return MIME_EXT_MAP[raw] || MIME_EXT_MAP[clean] || 'webm';
}

function saveBase64MediaToDisk(userId, mediaData, mimeType = 'audio/m4a', routePrefix = '/api/memories/media') {
  if (!mediaData || typeof mediaData !== 'string') return null;
  const base64Body = mediaData.includes(',') ? mediaData.split(',')[1] : mediaData;
  if (!base64Body || base64Body.length < 24) return null;

  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer || buffer.length < 16) return null;

  const ext = getExtensionFromMime(mimeType);
  const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const safeUserId = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${safeUserId}_${uniqueSuffix}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);

  fs.writeFileSync(filePath, buffer);
  return {
    filename,
    filePath,
    mediaUrl: `${routePrefix}/${filename}`,
    sizeBytes: buffer.length
  };
}

function resolveMediaPathSafe(filename) {
  const safeFilename = path.basename(String(filename || ''));
  if (!safeFilename || safeFilename.includes('..') || !/^[a-zA-Z0-9_.-]+$/.test(safeFilename)) {
    return null;
  }
  const fullPath = path.resolve(UPLOADS_DIR, safeFilename);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep) && fullPath !== UPLOADS_DIR) {
    return null;
  }
  return fullPath;
}

function deleteDiskMediaIfLocal(mediaUrl) {
  if (!mediaUrl || typeof mediaUrl !== 'string') return false;
  const cleanUrl = mediaUrl.split('?')[0];
  const prefixes = ['/api/memories/media/', '/api/conversations/media/'];
  const matchedPrefix = prefixes.find(p => cleanUrl.startsWith(p));
  if (!matchedPrefix) return false;

  const filename = cleanUrl.replace(matchedPrefix, '');
  const filePath = resolveMediaPathSafe(filename);
  if (!filePath || !fs.existsSync(filePath)) return false;

  try {
    fs.unlinkSync(filePath);
    return true;
  } catch (err) {
    console.warn('[SpeechService] Failed removing disk media:', err.message);
    return false;
  }
}

async function transcribeMedia({ base64Data, mimeType, language = 'en', existingTranscript = '' }) {
  return await transcribeMemoryMedia({
    base64Data,
    mimeType: mimeType || 'audio/webm',
    language,
    existingTranscript
  });
}

module.exports = {
  UPLOADS_DIR,
  getExtensionFromMime,
  saveBase64MediaToDisk,
  resolveMediaPathSafe,
  deleteDiskMediaIfLocal,
  transcribeMedia,
  getTranslatedSpeech,
  getSynthesizedSpeech
};
