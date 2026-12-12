/**
 * Smriti Persistent Audio Cache
 * 
 * Provides an IndexedDB-backed LRU cache for synthesized Bhashini neural audio clips.
 * Allows instant 0ms playback for repeated phrases across page reloads and routes.
 */

const DB_NAME = 'smriti_voice_cache_db';
const STORE_NAME = 'audio_blobs';
const DB_VERSION = 1;
const MAX_ENTRIES = 50;

let dbPromise = null;

function getDb() {
  if (typeof window === 'undefined' || !window.indexedDB) return null;
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            store.createIndex('timestamp', 'timestamp', { unique: false });
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

/**
 * Retrieves audio base64 from persistent storage
 */
export async function getPersistentAudio(key) {
  const db = await getDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ? req.result.audioBase64 : null);
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

/**
 * Persists an audio base64 buffer and maintains LRU size limits
 */
export async function setPersistentAudio(key, audioBase64, metadata = {}) {
  const db = await getDb();
  if (!db || !audioBase64) return;
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put({
      key,
      audioBase64,
      timestamp: Date.now(),
      ...metadata
    });

    // Prune oldest if exceeds MAX_ENTRIES
    const countReq = store.count();
    countReq.onsuccess = () => {
      if (countReq.result > MAX_ENTRIES) {
        const index = store.index('timestamp');
        const cursorReq = index.openCursor();
        let deleted = 0;
        const toDelete = countReq.result - MAX_ENTRIES;
        cursorReq.onsuccess = (e) => {
          const cursor = e.target.result;
          if (cursor && deleted < toDelete) {
            cursor.delete();
            deleted++;
            cursor.continue();
          }
        };
      }
    };
  } catch (e) {
    // Graceful no-op
  }
}

/**
 * Builds a deterministic, stable cache key
 */
export function buildAudioCacheKey({ text, language, role, speed = 1.0, provider = 'bhashini', voiceId = 'indic_tts' }) {
  const cleanText = (text || '').trim().replace(/\s+/g, ' ');
  const cleanLang = (language || 'en').toLowerCase().split('-')[0].split('_')[0];
  const roundedSpeed = Math.round((speed || 1.0) * 100) / 100;
  return `${provider}:${voiceId}:${cleanLang}:${role || 'saathi'}:${roundedSpeed}:${cleanText}`;
}
