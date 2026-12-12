/**
 * Procedural Web Audio API Ambience Synthesizer
 * 100% offline and self-contained. Generates peaceful morning birdsong,
 * gentle morning breeze, and resonant brass chime on interaction.
 */
export function createAudioAmbience() {
  let ctx = null;
  let isPlaying = false;
  let masterGain = null;
  let breezeGain = null;
  let birdTimer = null;

  function initAudioContext() {
    if (!ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContextClass();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.3, ctx.currentTime);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  // 1. Procedural Morning Breeze (Filtered Noise Swell)
  function startBreeze() {
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink noise generation
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2) * 0.08;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    // Low-pass filter for soft soothing wind tone
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, ctx.currentTime);

    breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.08, ctx.currentTime);

    noise.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(masterGain);
    noise.start();
  }

  // 2. Procedural Birdsong Chirp
  function playBirdChirp() {
    if (!ctx || !isPlaying) return;
    const osc = ctx.createOscillator();
    const chirpGain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;
    const baseFreq = 2200 + Math.random() * 900;

    // Pitch envelope for realistic warble
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.14);

    chirpGain.gain.setValueAtTime(0.001, now);
    chirpGain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    chirpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(chirpGain);
    chirpGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.2);

    // Occasional double-chirp
    if (Math.random() > 0.4) {
      setTimeout(() => {
        if (!ctx || !isPlaying) return;
        const now2 = ctx.currentTime;
        const osc2 = ctx.createOscillator();
        const chirpGain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(baseFreq * 1.15, now2);
        osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now2 + 0.05);
        osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, now2 + 0.12);

        chirpGain2.gain.setValueAtTime(0.001, now2);
        chirpGain2.gain.linearRampToValueAtTime(0.05, now2 + 0.03);
        chirpGain2.gain.exponentialRampToValueAtTime(0.001, now2 + 0.15);

        osc2.connect(chirpGain2);
        chirpGain2.connect(masterGain);
        osc2.start(now2);
        osc2.stop(now2 + 0.16);
      }, 160);
    }

    // Schedule next chirp after 3-7 seconds
    scheduleNextChirp();
  }

  function scheduleNextChirp() {
    if (!isPlaying) return;
    const delay = 3200 + Math.random() * 4500;
    birdTimer = setTimeout(() => {
      playBirdChirp();
    }, delay);
  }

  return {
    toggle() {
      initAudioContext();
      isPlaying = !isPlaying;
      if (isPlaying) {
        startBreeze();
        scheduleNextChirp();
      } else {
        if (birdTimer) clearTimeout(birdTimer);
        if (masterGain) masterGain.gain.setValueAtTime(0, ctx.currentTime);
      }
      return isPlaying;
    },

    setVolume(val) {
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), ctx.currentTime);
      }
    },

    // 3. Resonant Brass Chime for Object Interactions
    playBrassChime() {
      initAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Primary harmonic bell frequencies
      const freqs = [880, 1760, 2640, 3520];
      const gains = [0.12, 0.06, 0.025, 0.01];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);

        g.gain.setValueAtTime(gains[idx], now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 1.85);
      });
    }
  };
}
