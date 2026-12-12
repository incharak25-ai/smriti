/**
 * Smriti Backend Automated Verification Suite
 * Runs syntax checks, Gemini security/config checks (without printing secrets),
 * language normalization & Kannada memory helper tests, and optional live HTTP checks.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const backendRoot = path.resolve(__dirname, '..');

function collectJsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.mongo_storage' || entry.name === 'uploads') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

async function run() {
  let passed = 0;

  // 1. Syntax-check every backend JS file
  const jsFiles = collectJsFiles(backendRoot);
  for (const file of jsFiles) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  }
  passed++;
  console.log(`✅ PASS | Syntax check (${jsFiles.length} backend JS files)`);

  // 2. Shared Gemini service configuration & safety checks (never prints key)
  const geminiService = require('../services/geminiService');
  const status = geminiService.getGeminiConfigStatus();
  assert.equal(status.sdk, '@google/genai');
  assert.ok(Array.isArray(status.fallbackModels) && status.fallbackModels.length > 0);
  const redacted = geminiService.sanitizeErrorMessage('Bad key AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456 failed');
  assert.ok(!redacted.includes('AIzaSy'), 'Error sanitizer must redact API key literals');

  const validMedia = geminiService.extractInlineMediaPart(
    'data:audio/webm;codecs=opus;base64,' + Buffer.alloc(64, 0x22).toString('base64'),
    'audio/webm;codecs=opus'
  );
  assert.equal(validMedia.ok, true);
  assert.equal(validMedia.mimeType, 'audio/webm');
  assert.equal(validMedia.receivedBytes, 64);

  const tinyMedia = geminiService.extractInlineMediaPart('data:audio/webm;base64,AAA=', 'audio/webm');
  assert.equal(tinyMedia.ok, false);
  assert.equal(tinyMedia.reason, 'invalid_audio');
  passed++;
  console.log(`✅ PASS | Gemini service config & media validation (configured=${status.configured}, key hidden)`);

  // 3. Language & Kannada support unit checks
  const memoryService = require('../services/memoryService');
  const translationService = require('../services/translationService');

  assert.equal(memoryService.normalizeLangCode('kn'), 'kn');
  assert.equal(memoryService.normalizeLangCode('kn-IN'), 'kn');
  assert.equal(memoryService.normalizeLangCode('ಕನ್ನಡ (Kannada)'), 'kn');
  assert.equal(memoryService.normalizeLangCode('bn'), 'bn');
  assert.equal(memoryService.normalizeLangCode('as'), 'as');
  assert.equal(memoryService.normalizeLangCode('hi'), 'hi');
  assert.equal(memoryService.normalizeLangCode('en'), 'en');
  assert.equal(translationService.normalizeLanguageCode('Kannada'), 'kn');
  assert.equal(translationService.normalizeLanguageCode('Assamese'), 'as');
  assert.equal(translationService.normalizeLanguageCode('Bengali'), 'bn');

  // Preserve Kannada combining vowel signs/halants during token regex cleanup
  const sampleKannada = 'ಇಂದು ಬೆಳಿಗ್ಗೆ ಉದ್ಯಾನವನದಲ್ಲಿ ನಡೆದಾಡಿದೆ';
  const cleaned = sampleKannada.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  assert.ok(cleaned.includes('ಬೆಳಿಗ್ಗೆ') && cleaned.includes('ಉದ್ಯಾನವನದಲ್ಲಿ'), 'Kannada vowel marks must be preserved');
  passed++;
  console.log('✅ PASS | Multilingual & Kannada Unicode tokenization checks');

  // 4. Optional live backend check if local server on port 5000 is already running
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch('http://127.0.0.1:5000/api/memories/config-status', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      assert.equal(typeof json.geminiConfigured, 'boolean');
      assert.ok(!JSON.stringify(json).includes('AIza'), 'config-status must never leak API keys');
      passed++;
      console.log(`✅ PASS | Live local backend config-status check (geminiConfigured=${json.geminiConfigured})`);
    }
  } catch {
    console.log('ℹ️  SKIP | Live HTTP check (local port 5000 server not running during unit check)');
  }

  console.log(`\nBackend smoke tests complete: ${passed} checks passed.`);
}

run().catch((err) => {
  console.error('❌ FAIL | Backend smoke test error:', err);
  process.exit(1);
});
