/**
 * Multi-Environment Procedural Web Audio API Ambience Synthesizer
 * 
 * 100% offline, lightweight, and self-contained. Generates authentic,
 * comforting ambient soundscapes tailored to each cultural world:
 * - Home: Gentle morning breeze & birdsong
 * - Assamese Village: Bamboo rustle, rural morning birds & pastoral flute tone
 * - Local Market: Gentle market bustle, brass scale chime & bicycle bell ping
 * - Brahmaputra Riverside: Rhythmic flowing water waves & gentle breeze
 * - Family Celebration: Festive warm tanpura drone & brass temple bell
 * - Nature Garden: Water trickle, singing birds & gentle leafy wind
 */

export function createMultiAmbienceSynthesizer() {
  let ctx = null;
  let masterGain = null;
  let activeType = null;
  let isPlaying = false;
  let activeNodes = [];
  let loopTimer = null;

  function initContext() {
    if (!ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContextClass();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.28, ctx.currentTime);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function stopAllNodes() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    activeNodes.forEach(node => {
      try {
        if (node.stop) node.stop();
        if (node.disconnect) node.disconnect();
      } catch (e) {}
    });
    activeNodes = [];
  }

  // 1. Noise Generator Helper (Pink noise for natural soothing sounds)
  function createFilteredNoise(filterFreq = 400, filterType = 'lowpass', gainValue = 0.08) {
    if (!ctx) return null;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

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

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    noise.start();
    activeNodes.push(noise, filter, gain);
    return { noise, filter, gain };
  }

  // 2. Chime / Bell Helper
  function playHarmonicChime(freq = 1200, decay = 1.2, volume = 0.05) {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + decay + 0.1);
  }

  // 3. Bird Chirp Helper
  function playBirdChirp() {
    if (!ctx || !isPlaying) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const chirpGain = ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 2200 + Math.random() * 900;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.14);

    chirpGain.gain.setValueAtTime(0.001, now);
    chirpGain.gain.linearRampToValueAtTime(0.045, now + 0.04);
    chirpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(chirpGain);
    chirpGain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  // 4. Soundscapes by Environment Type
  function playHomeAmbience() {
    createFilteredNoise(380, 'lowpass', 0.06); // Soft breeze
    loopTimer = setInterval(() => {
      if (Math.random() > 0.4) playBirdChirp();
    }, 3800);
  }

  function playVillageAmbience() {
    createFilteredNoise(320, 'lowpass', 0.07); // Bamboo breeze
    loopTimer = setInterval(() => {
      if (Math.random() > 0.35) playBirdChirp();
      if (Math.random() > 0.75) playHarmonicChime(780, 1.8, 0.03); // Distant rural chime
    }, 4200);
  }

  function playMarketAmbience() {
    // Gentle layered murmur noise
    createFilteredNoise(520, 'bandpass', 0.05);
    createFilteredNoise(220, 'lowpass', 0.04);
    loopTimer = setInterval(() => {
      if (Math.random() > 0.5) {
        // Brass scale or bicycle bell ping
        playHarmonicChime(1550, 0.8, 0.035);
        setTimeout(() => playHarmonicChime(1980, 0.9, 0.03), 120);
      }
    }, 5500);
  }

  function playRiversideAmbience() {
    const noiseObj = createFilteredNoise(280, 'lowpass', 0.07);
    // Modulate filter for gentle lapping river waves
    if (noiseObj && ctx) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.18, ctx.currentTime); // 5.5s cycle wave
      lfoGain.gain.setValueAtTime(140, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(noiseObj.filter.frequency);
      lfo.start();
      activeNodes.push(lfo, lfoGain);
    }
    loopTimer = setInterval(() => {
      if (Math.random() > 0.6) playBirdChirp();
    }, 6000);
  }

  function playCelebrationAmbience() {
    // Warm tanpura harmonic drone (Sa - Pa - Sa)
    if (!ctx) return;
    const baseSa = 138.59; // C#3
    const freqs = [baseSa, baseSa * 1.5, baseSa * 2]; // Sa, Pa, high Sa
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      gain.gain.setValueAtTime(0.015 / (idx + 1), ctx.currentTime);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      activeNodes.push(osc, gain);
    });

    createFilteredNoise(300, 'lowpass', 0.03); // Soft ambient air
    loopTimer = setInterval(() => {
      if (Math.random() > 0.45) {
        playHarmonicChime(880, 2.4, 0.04); // Resonant temple bell
      }
    }, 6500);
  }

  function playGardenAmbience() {
    createFilteredNoise(350, 'lowpass', 0.05); // Garden breeze
    // Water basin trickle
    createFilteredNoise(850, 'bandpass', 0.035);
    loopTimer = setInterval(() => {
      if (Math.random() > 0.3) playBirdChirp();
    }, 2800);
  }

  // Public Interface
  function setEnvironmentSound(type) {
    activeType = type;
    if (!isPlaying) return;
    stopAllNodes();

    switch (type) {
      case 'village_pastoral':
        playVillageAmbience();
        break;
      case 'market_bustle':
        playMarketAmbience();
        break;
      case 'river_waves':
        playRiversideAmbience();
        break;
      case 'festive_shehnai':
        playCelebrationAmbience();
        break;
      case 'garden_flow':
        playGardenAmbience();
        break;
      case 'breeze_birds':
      default:
        playHomeAmbience();
        break;
    }
  }

  function start(soundType = 'breeze_birds') {
    initContext();
    isPlaying = true;
    setEnvironmentSound(soundType);
  }

  function stop() {
    isPlaying = false;
    stopAllNodes();
  }

  function playBellChime() {
    initContext();
    playHarmonicChime(1040, 2.0, 0.06);
  }

  function setVolume(val) {
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), ctx.currentTime);
    }
  }

  return {
    start,
    stop,
    setEnvironmentSound,
    playBellChime,
    setVolume,
    get isPlaying() {
      return isPlaying;
    }
  };
}
