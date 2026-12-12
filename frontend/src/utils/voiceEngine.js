/**
 * Smriti Neural Voice Engine
 * 
 * Provides natural-sounding, emotionally engaging voice experiences tailored for older adults.
 * Supports three distinct voice roles:
 *  1. Saathi: Warm, gentle, friendly companion voice (0.90x pacing)
 *  2. Story Narrator: Expressive, cinematic, emotionally engaging storytelling voice (0.84x pacing)
 *  3. Daily Reminder: Calm, clear, reassuring voice for care & medications (0.92x pacing)
 * 
 * Languages: English (en-IN), Hindi (hi-IN), Assamese (as-IN)
 * Architecture:
 *  - Primary: Digital India Bhashini Neural TTS with 20-second request tolerance
 *  - Caching: Tier-1 In-memory LRU + Tier-2 Persistent IndexedDB cache for instant 0ms replay
 *  - Loading: Instant text display + subtle listening/loading indicator + cancellation support
 *  - Offline Guard: Clean offline fallback for en/hi; strict guard for Assamese (never routes to English voices)
 */

import { synthesizeSpeechApi } from '../services/api';
import { 
  getPersistentAudio, 
  setPersistentAudio, 
  buildAudioCacheKey 
} from './audioCache';

// In-memory LRU cache for audio base64 buffers
const memoryAudioCache = new Map();
const MAX_MEMORY_CACHE = 60;

function setMemoryCache(key, value) {
  if (memoryAudioCache.size >= MAX_MEMORY_CACHE) {
    const firstKey = memoryAudioCache.keys().next().value;
    memoryAudioCache.delete(firstKey);
  }
  memoryAudioCache.set(key, value);
}

// Active playback & network state
let activeAudio = null;
let activeUtterance = null;
let activeAbortController = null;
let activeRequestId = 0;
let lastSpokenText = '';
let lastSpokenLang = 'en';
let lastSpokenRole = 'saathi';
let activeSpeechEngine = 'bhashini_neural_tts'; // 'bhashini_neural_tts' | 'system_speech' | 'offline_text'

export function getActiveSpeechEngine() {
  return activeSpeechEngine;
}

// Voice Role Profiles (Natural adult characteristics — no artificial high pitch)
export const VOICE_ROLES = {
  saathi: {
    id: 'saathi',
    title: 'Saathi (Companion)',
    hindiTitle: 'साथी (स्नेही साथी)',
    assameseTitle: 'সাৰথি (মৰমৰ সংগী)',
    desc: 'Natural, warm, friendly adult companion. Calm and emotionally reassuring.',
    pitch: 1.0, // Natural adult frequency — calm & grounded
    rateMultiplier: 0.90, // Gentle, reassuring pacing
    preferredGenders: ['female'],
    neuralKeywords: ['swara', 'neerja', 'zira', 'kavya', 'natural', 'conversational']
  },
  narrator: {
    id: 'narrator',
    title: 'Story Narrator',
    hindiTitle: 'कथा वाचक (कहानियां)',
    assameseTitle: 'সাধু কওঁতা (কাহিনীকাৰ)',
    desc: 'Expressive, natural adult storyteller with appropriate dramatic pauses and warmth.',
    pitch: 0.98, // Natural adult resonance
    rateMultiplier: 0.84, // Cinematic storytelling pacing
    preferredGenders: ['female', 'male'],
    neuralKeywords: ['madhur', 'prabhat', 'david', 'george', 'natural', 'expressive']
  },
  reminder: {
    id: 'reminder',
    title: 'Daily Reminder',
    hindiTitle: 'दैनिक स्मरण (दवाइयां)',
    assameseTitle: 'দৈনন্দিন সোঁৱৰণী (ঔষধ)',
    desc: 'Clear, gentle, conversational adult voice for care routines and medications.',
    pitch: 1.0, // Clear, grounded natural pitch
    rateMultiplier: 0.92, // Clear, slightly brisk guidance pacing
    preferredGenders: ['female'],
    neuralKeywords: ['kalpana', 'swara', 'neerja', 'reassuring']
  }
};

// Global Voice Settings (Persisted in localStorage)
export function getVoiceSettings() {
  if (typeof window === 'undefined') {
    return { role: 'saathi', speed: 0.9, volume: 1.0, subtitlesEnabled: true };
  }
  try {
    const saved = localStorage.getItem('smriti_neural_voice_settings');
    if (saved) {
      return { ...JSON.parse(saved) };
    }
  } catch (e) {}
  return { role: 'saathi', speed: 0.9, volume: 1.0, subtitlesEnabled: true };
}

export function saveVoiceSettings(settings) {
  if (typeof window === 'undefined') return;
  try {
    const current = getVoiceSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem('smriti_neural_voice_settings', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('smriti_voice_settings_changed', { detail: updated }));
  } catch (e) {}
}

/**
 * Finds the highest-quality neural voice installed on the user's system (for offline fallback)
 */
export function findBestNeuralVoice(langCode = 'en', role = 'saathi') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;

  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices || voices.length === 0) return null;

  const code = (langCode || 'en').toLowerCase();
  const roleConfig = VOICE_ROLES[role] || VOICE_ROLES.saathi;
  const keywords = roleConfig.neuralKeywords;

  // 1. First priority: Exact language code + Neural identifier in name
  let candidate = voices.find(v => {
    const vLang = v.lang.toLowerCase();
    const vName = v.name.toLowerCase();
    const langMatch = vLang.startsWith(code) || (code.startsWith('hi') && vLang.includes('hi')) || (code.startsWith('as') && vLang.includes('as'));
    const isNeural = vName.includes('natural') || vName.includes('neural') || vName.includes('online');
    const keywordMatch = keywords.some(k => vName.includes(k));
    return langMatch && (isNeural || keywordMatch);
  });

  // 2. Second priority: Language match with keyword preference
  if (!candidate) {
    candidate = voices.find(v => {
      const vLang = v.lang.toLowerCase();
      const vName = v.name.toLowerCase();
      const langMatch = vLang.startsWith(code) || (code.startsWith('hi') && vLang.includes('hi'));
      return langMatch && keywords.some(k => vName.includes(k));
    });
  }

  // 3. Third priority: Any voice matching language code (e.g. hi-IN, kn-IN, bn-IN, en-IN, as-IN)
  if (!candidate) {
    if (code.startsWith('hi')) {
      candidate = voices.find(v => v.lang.toLowerCase().startsWith('hi')) || null;
    } else if (code.startsWith('kn')) {
      candidate = voices.find(v => v.lang.toLowerCase().startsWith('kn') || v.name.toLowerCase().includes('kannada')) || null;
    } else if (code.startsWith('bn')) {
      candidate = voices.find(v => v.lang.toLowerCase().startsWith('bn') || v.name.toLowerCase().includes('bengali')) || null;
    } else if (code.startsWith('as')) {
      candidate = voices.find(v => v.lang.toLowerCase().startsWith('as') || v.name.toLowerCase().includes('assamese')) || null;
    } else {
      candidate = voices.find(v => v.lang.toLowerCase() === 'en-in' || v.name.toLowerCase().includes('india')) ||
                  voices.find(v => v.lang.toLowerCase().startsWith('en')) || null;
    }
  }

  return candidate;
}

/**
 * Checks whether an authentic Assamese voice exists on the user's operating system
 */
export function hasNativeAssameseVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.some(v => v.lang.toLowerCase().startsWith('as') || v.name.toLowerCase().includes('assamese'));
}

/**
 * Broadcasts live subtitles & state to the Floating Subtitle Banner
 */
function broadcastSubtitle(text, role, isPlaying, isLoading = false, offlineNotice = false) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('smriti_speech_subtitle', {
      detail: { 
        text, 
        role, 
        isPlaying, 
        isLoading,
        offlineNotice,
        timestamp: Date.now() 
      }
    })
  );
}

/**
 * Stops any ongoing audio playback and cancels active network synthesis immediately
 */
export function stopVoiceSpeech() {
  activeRequestId++;

  // Abort any in-flight Bhashini neural request immediately
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch (e) {}
    activeAbortController = null;
  }

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.src = '';
      activeAudio = null;
    } catch (e) {}
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      activeUtterance = null;
    } catch (e) {}
  }

  broadcastSubtitle('', 'saathi', false, false, false);
}

/**
 * Pauses active speech
 */
export function pauseVoiceSpeech() {
  if (activeAudio && !activeAudio.paused) {
    activeAudio.pause();
    broadcastSubtitle(lastSpokenText, lastSpokenRole, false, false, false);
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
    broadcastSubtitle(lastSpokenText, lastSpokenRole, false, false, false);
    return true;
  }
  return false;
}

/**
 * Resumes paused speech
 */
export function resumeVoiceSpeech() {
  if (activeAudio && activeAudio.paused) {
    activeAudio.play();
    broadcastSubtitle(lastSpokenText, lastSpokenRole, true, false, false);
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
    broadcastSubtitle(lastSpokenText, lastSpokenRole, true, false, false);
    return true;
  }
  return false;
}

/**
 * Replays the last spoken phrase
 */
export function replayLastVoiceSpeech(callbacks = {}) {
  if (!lastSpokenText) return;
  speakWithRole({
    text: lastSpokenText,
    langCode: lastSpokenLang,
    role: lastSpokenRole,
    ...callbacks
  });
}

export const replayLastSpoken = replayLastVoiceSpeech;

/**
 * Primary Voice Speaking Function
 * 
 * 1. Checks memory & IndexedDB cache for pre-synthesized Bhashini neural audio.
 * 2. If not cached, shows subtle listening/loading indicator + full text immediately.
 * 3. Fetches Bhashini neural audio with a 20-second timeout.
 * 4. Plays returned WAV audio via browser HTML5 Audio API at the role's rate multiplier.
 * 5. If offline/error:
 *    - en/hi fallback to installed system voices.
 *    - Assamese NEVER falls back to an unrelated English voice; shows text + polite offline notice.
 */
export async function speakWithRole({
  text,
  langCode = 'en',
  role = 'saathi',
  speedMultiplier = null,
  volume = null,
  bypassCache = false,
  onStart,
  onEnd,
  onError
}) {
  if (!text || typeof window === 'undefined') return;

  stopVoiceSpeech();
  const requestId = ++activeRequestId;

  const settings = getVoiceSettings();
  const effectiveRole = role || settings.role || 'saathi';
  const roleConfig = VOICE_ROLES[effectiveRole] || VOICE_ROLES.saathi;
  const effectiveSpeed = (speedMultiplier || settings.speed || 0.9) * roleConfig.rateMultiplier;
  const effectiveVolume = volume !== null ? volume : (settings.volume !== null ? settings.volume : 1.0);

  lastSpokenText = text;
  lastSpokenLang = langCode;
  lastSpokenRole = effectiveRole;

  // Format text for natural pronunciation & appropriate pauses
  const cleanedText = text
    .replace(/[🌸❤️✅⏳💊🩺👦📅⚡🎉✨🔥🧠🍲🌙🍋🍵🥬🧺🦏🦅🦌🌿🎭🎨🌟🦚🏛️🛶🔔👁️]/gu, '')
    .replace(/;/g, ',')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanedText) {
    if (onEnd) onEnd();
    return;
  }

  const cacheKey = buildAudioCacheKey({
    text: cleanedText,
    language: langCode,
    role: effectiveRole,
    speed: effectiveSpeed,
    provider: 'bhashini',
    voiceId: 'indic_tts'
  });

  // Helper to play base64 audio via browser Audio API
  async function playBase64Audio(base64Data) {
    if (requestId !== activeRequestId) return false;

    activeSpeechEngine = 'bhashini_neural_tts';
    const audioSrc = base64Data.startsWith('data:') 
      ? base64Data 
      : `data:audio/wav;base64,${base64Data}`;

    const audio = new Audio(audioSrc);
    audio.playbackRate = effectiveSpeed;
    audio.volume = effectiveVolume;
    activeAudio = audio;

    audio.onplay = () => {
      if (requestId === activeRequestId) {
        broadcastSubtitle(cleanedText, effectiveRole, true, false, false);
        if (onStart) onStart();
      }
    };

    audio.onended = () => {
      if (requestId === activeRequestId) {
        activeAudio = null;
        broadcastSubtitle('', effectiveRole, false, false, false);
        if (onEnd) onEnd();
      }
    };

    audio.onerror = () => {
      activeAudio = null;
      handleFallback();
    };

    try {
      await audio.play();
      return true;
    } catch (playErr) {
      activeAudio = null;
      handleFallback();
      return false;
    }
  }

  // 1. TIER 1: Check in-memory LRU cache
  if (!bypassCache && memoryAudioCache.has(cacheKey)) {
    const cachedData = memoryAudioCache.get(cacheKey);
    const played = await playBase64Audio(cachedData);
    if (played) return;
  }

  // 2. TIER 2: Check persistent IndexedDB cache (0ms instant playback across reloads)
  if (!bypassCache) {
    try {
      const persistedData = await getPersistentAudio(cacheKey);
      if (persistedData && requestId === activeRequestId) {
        setMemoryCache(cacheKey, persistedData);
        const played = await playBase64Audio(persistedData);
        if (played) return;
      }
    } catch (e) {}
  }

  // 3. SHOW LOADING EXPERIENCE
  // Broadcast subtitle with isLoading = true so the older adult sees the text immediately
  // and knows the voice is being prepared (subtle listening/loading indicator)
  broadcastSubtitle(cleanedText, effectiveRole, false, true, false);

  // 4. PRIMARY PROVIDER: Fetch from Bhashini Neural TTS Service with 20s timeout
  const abortController = new AbortController();
  activeAbortController = abortController;

  try {
    const synthResult = await synthesizeSpeechApi({
      textToSpeak: cleanedText,
      targetLanguage: langCode,
      voiceRole: effectiveRole,
      signal: abortController.signal
    });

    if (requestId !== activeRequestId) return;
    activeAbortController = null;

    if (synthResult && synthResult.audio_base64) {
      // Store in memory & persistent cache
      setMemoryCache(cacheKey, synthResult.audio_base64);
      setPersistentAudio(cacheKey, synthResult.audio_base64, {
        lang: langCode,
        role: effectiveRole,
        engine: synthResult.engine || 'Official Bhashini API (Live Voice)'
      });

      const played = await playBase64Audio(synthResult.audio_base64);
      if (played) return;
    }
  } catch (apiErr) {
    // If request was cancelled by user, exit quietly
    if (requestId !== activeRequestId || abortController.signal.aborted) {
      return;
    }
  }

  activeAbortController = null;

  // 5. OFFLINE / FALLBACK HANDLER
  handleFallback();

  function handleFallback() {
    if (requestId !== activeRequestId) return;

    const isAssamese = (langCode || '').toLowerCase().startsWith('as');

    // Strict Assamese Guard: NEVER pass Assamese text to an English or Hindi system voice!
    if (isAssamese) {
      const hasNativeVoice = hasNativeAssameseVoice();
      if (!hasNativeVoice) {
        activeSpeechEngine = 'offline_text';
        // Display Assamese text clearly with polite offline message
        broadcastSubtitle(cleanedText, effectiveRole, false, false, true);
        if (onStart) onStart();

        // Calculate natural reading duration based on character count (approx 65ms per char, min 4s)
        const readingDuration = Math.max(4000, cleanedText.length * 75);
        setTimeout(() => {
          if (requestId === activeRequestId) {
            broadcastSubtitle('', effectiveRole, false, false, false);
            if (onEnd) onEnd();
          }
        }, readingDuration);
        return;
      }
    }

    // For English & Hindi (or Assamese if a native voice exists in OS):
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      broadcastSubtitle(cleanedText, effectiveRole, false, false, true);
      if (onEnd) onEnd();
      return;
    }

    activeSpeechEngine = 'system_speech';

    try {
      window.speechSynthesis.cancel();
    } catch (e) {}

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    const matchedVoice = findBestNeuralVoice(langCode, effectiveRole);

    utterance.rate = effectiveSpeed;
    utterance.pitch = roleConfig.pitch;
    utterance.volume = effectiveVolume;

    const fallbackBcp47 = langCode?.startsWith('hi')
      ? 'hi-IN'
      : langCode?.startsWith('kn')
        ? 'kn-IN'
        : langCode?.startsWith('bn')
          ? 'bn-IN'
          : langCode?.startsWith('as')
            ? 'as-IN'
            : 'en-IN';
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang || fallbackBcp47;
    } else {
      utterance.lang = fallbackBcp47;
    }

    utterance.onstart = () => {
      if (requestId === activeRequestId) {
        broadcastSubtitle(cleanedText, effectiveRole, true, false, false);
        if (onStart) onStart();
      }
    };

    utterance.onend = () => {
      if (requestId === activeRequestId) {
        activeUtterance = null;
        broadcastSubtitle('', effectiveRole, false, false, false);
        if (onEnd) onEnd();
      }
    };

    utterance.onerror = (err) => {
      if (requestId === activeRequestId) {
        activeUtterance = null;
        broadcastSubtitle('', effectiveRole, false, false, false);
        if (onError) onError(err);
        if (onEnd) onEnd();
      }
    };

    activeUtterance = utterance;

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utterance);
    } catch (speakErr) {
      if (requestId === activeRequestId && onEnd) onEnd();
    }
  }
}
