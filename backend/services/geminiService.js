const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const DEFAULT_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-flash-latest'
];

let cachedClient = null;
let cachedApiKey = null;

function sanitizeErrorMessage(rawMessage = '') {
  const clean = String(rawMessage || '').trim();
  if (!clean) return 'AI provider could not process the request.';
  // Strip anything resembling an API key (AIza...) if ever echoed by upstream errors
  const redacted = clean.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
  if (/api[_ ]?key|unauthenticated|permission|quota|401|403/i.test(redacted)) {
    return 'AI provider rejected the request (verify GEMINI_API_KEY permissions or quota).';
  }
  return redacted.slice(0, 220);
}

function getRawGeminiApiKey() {
  const candidate = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!candidate) return '';
  if (/your_gemini_api_key|replace_with|placeholder|changeme/i.test(candidate)) {
    return '';
  }
  return candidate;
}

function isGeminiConfigured() {
  return Boolean(getRawGeminiApiKey());
}

function getGeminiClient() {
  const apiKey = getRawGeminiApiKey();
  if (!apiKey) {
    cachedClient = null;
    cachedApiKey = null;
    return null;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function getGeminiModels() {
  const envModel = (process.env.GEMINI_MODEL || '').trim();
  if (!envModel) return [...DEFAULT_GEMINI_MODELS];
  return [envModel, ...DEFAULT_GEMINI_MODELS.filter(m => m !== envModel)];
}

function getGeminiConfigStatus() {
  const configured = isGeminiConfigured();
  const models = getGeminiModels();
  return {
    configured,
    sdk: '@google/genai',
    primaryModel: models[0],
    fallbackModels: models.slice(1)
  };
}

function extractResponseText(response) {
  if (!response) return '';
  if (typeof response.text === 'string' && response.text.trim()) {
    return response.text.trim();
  }
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map(p => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
  }
  return '';
}

/**
 * Normalizes a base64 string or data URL (e.g. data:audio/webm;codecs=opus;base64,...)
 * into raw base64 + stripped MIME type acceptable to Gemini inlineData.
 */
function extractInlineMediaPart(mediaInput, defaultMimeType = 'audio/webm', minBytes = 16) {
  let declaredMime = String(defaultMimeType || 'audio/webm');
  let rawBase64 = '';

  if (typeof mediaInput === 'string' && mediaInput.trim()) {
    const trimmed = mediaInput.trim();
    const dataUrlMatch = trimmed.match(/^data:([^;,]+)(?:;[^,]*)?,(.*)$/s);
    if (dataUrlMatch) {
      declaredMime = dataUrlMatch[1];
      rawBase64 = dataUrlMatch[2].trim();
    } else if (trimmed.includes(',')) {
      rawBase64 = trimmed.split(',')[1].trim();
    } else {
      rawBase64 = trimmed;
    }
  }

  const mimeType = declaredMime.split(';')[0].trim().toLowerCase() || 'audio/webm';
  const receivedBytes = rawBase64 ? Buffer.from(rawBase64, 'base64').length : 0;

  if (!mimeType.startsWith('audio/') && !mimeType.startsWith('video/')) {
    return {
      ok: false,
      reason: 'unsupported_format',
      mimeType,
      base64: rawBase64,
      receivedBytes,
      message: `Unsupported media format (${mimeType}). Please record standard WebM, MP4, WAV, or OGG audio/video.`
    };
  }

  if (rawBase64 && receivedBytes < minBytes) {
    return {
      ok: false,
      reason: 'invalid_audio',
      mimeType,
      base64: rawBase64,
      receivedBytes,
      message: 'Recorded audio or video is empty or corrupted. Please record at least 1 second of speech.'
    };
  }

  return {
    ok: true,
    reason: 'ok',
    mimeType,
    base64: rawBase64,
    receivedBytes
  };
}

/**
 * Shared @google/genai invocation helper with multi-model fallback cascade.
 */
async function generateWithGeminiFallback({ contents, config = {}, minLength = 1 }) {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      reason: 'unconfigured',
      text: '',
      model: null,
      errorMessage: 'GEMINI_API_KEY is not configured on the backend server.'
    };
  }

  let lastError = null;
  const models = getGeminiModels();

  for (const modelName of models) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config
      });
      const text = extractResponseText(response);
      if (text.length >= minLength) {
        return {
          ok: true,
          reason: 'ok',
          text,
          model: modelName,
          errorMessage: null
        };
      }
    } catch (err) {
      lastError = err;
      console.warn(`[GeminiService] Model ${modelName} failed:`, sanitizeErrorMessage(err?.message));
    }
  }

  return {
    ok: false,
    reason: 'provider_error',
    text: '',
    model: null,
    errorMessage: sanitizeErrorMessage(lastError?.message)
  };
}

module.exports = {
  DEFAULT_GEMINI_MODELS,
  isGeminiConfigured,
  getGeminiClient,
  getGeminiModels,
  getGeminiConfigStatus,
  extractResponseText,
  extractInlineMediaPart,
  generateWithGeminiFallback,
  sanitizeErrorMessage
};
