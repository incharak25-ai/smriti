import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { speakLocalized, stopSpeech } from '../../utils/speechUtils';
import { Volume2, VolumeX, Sparkles, ArrowRight, SkipForward } from 'lucide-react';

export default function CinematicIntro({ onComplete }) {
  const { t, i18n } = useTranslation();
  const [phase, setPhase] = useState(0); // 0: Dark, 1: Sunrise, 2: Neighbourhood, 3: Approach Home, 4: Doorway Transition
  const [isMuted, setIsMuted] = useState(false);
  const audioContextRef = useRef(null);
  const oscillatorRefs = useRef([]);

  // Synthesize soft ambient Indian morning drone (Tanpura/Bansuri harmony)
  useEffect(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      // Base tanpura root (Sa - D3: 146.83 Hz & Pa - A3: 220.0 Hz)
      const freqs = [146.83, 220.0, 293.66, 440.0];
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.01, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 3);
      master.connect(ctx.destination);

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq + (Math.random() * 0.4 - 0.2), ctx.currentTime);

        gain.gain.setValueAtTime(0.02 / (idx + 1), ctx.currentTime);
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        oscillatorRefs.current.push({ osc, gain });
      });
    } catch (e) {
      console.warn('Cinematic intro audio synth warning:', e);
    }

    return () => {
      try {
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
        }
      } catch (e) {}
      stopSpeech();
    };
  }, []);

  // Story phases sequencer
  useEffect(() => {
    // Phase 0: Dark Screen (2s)
    const t0 = setTimeout(() => setPhase(1), 1600);
    // Phase 1: Sunrise over Indian Horizon (4s)
    const t1 = setTimeout(() => {
      setPhase(2);
      // Speak warm greeting in selected language
      const lang = i18n.language || 'en';
      let greeting = "Namaste. Welcome home. Every sunrise brings a new morning of warmth, memories, and togetherness. Welcome to Smriti.";
      if (lang === 'hi') {
        greeting = "नमस्ते। आपका अपने घर में स्वागत है। हर नई सुबह अपने साथ प्यार, सुखद यादें और अपनापन लाती है। स्मृति में आपका स्वागत है।";
      } else if (lang === 'as') {
        greeting = "নমস্কাৰ। আপোনাৰ ঘৰলৈ স্বাগতম। প্ৰতিটো পুৱাই কঢ়িয়াই আনে নতুন আশা আৰু মৰমৰ স্মৃতি। স্মৃতিলৈ আপোনাক স্বাগতম।";
      }
      if (!isMuted) {
        speakLocalized({ text: greeting, langCode: lang, rate: 0.84 });
      }
    }, 4500);
    // Phase 2: Cinematic flight through peaceful neighbourhood (4.5s)
    const t2 = setTimeout(() => setPhase(3), 8500);
    // Phase 3: Approach traditional veranda & front door (4s)
    const t3 = setTimeout(() => setPhase(4), 12500);
    // Phase 4: Dissolve into 3D Sanctuary
    const t4 = setTimeout(() => {
      handleComplete();
    }, 15500);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [i18n.language, isMuted]);

  const handleComplete = () => {
    localStorage.setItem('smriti_intro_seen', 'true');
    stopSpeech();
    if (onComplete) onComplete();
  };

  const toggleMute = () => {
    setIsMuted(prev => {
      const next = !prev;
      if (next) {
        stopSpeech();
        if (audioContextRef.current) {
          audioContextRef.current.suspend();
        }
      } else {
        if (audioContextRef.current) {
          audioContextRef.current.resume();
        }
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black flex flex-col items-center justify-center select-none">
      {/* Top Controls */}
      <div className="absolute top-6 left-6 right-6 flex items-center justify-between z-40">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
          <span>{t('intro.experience', 'A Peaceful Morning Journey')}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleMute}
            className="p-3 rounded-full bg-white/15 hover:bg-white/25 text-white backdrop-blur-md transition-all active:scale-95"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-rose-300" /> : <Volume2 className="w-5 h-5 text-amber-300" />}
          </button>

          <button
            onClick={handleComplete}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm shadow-xl backdrop-blur-md transition-all hover:scale-105 active:scale-95"
          >
            <span>{t('intro.skip', 'Skip to Home')}</span>
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Atmospheric Layers */}
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        {/* Layer 1: Sky Gradient animating from Dawn Blue to Warm Indian Saffron */}
        <div
          className={`absolute inset-0 transition-opacity duration-3000 ease-in-out ${
            phase === 0
              ? 'bg-gradient-to-b from-[#0a0c16] via-[#101426] to-[#08090f]'
              : phase === 1
              ? 'bg-gradient-to-b from-[#1a1c36] via-[#61283a] to-[#d97736]'
              : 'bg-gradient-to-b from-[#385e82] via-[#e8905b] to-[#fce4b8]'
          }`}
        />

        {/* Layer 2: Rising Morning Sun with Golden Glow */}
        <div
          className={`absolute rounded-full transition-all duration-4000 ease-out pointer-events-none ${
            phase >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
          }`}
          style={{
            width: '280px',
            height: '280px',
            bottom: phase >= 2 ? '28%' : '14%',
            background: 'radial-gradient(circle, #fff1b8 0%, #ff9e2c 40%, rgba(255,145,44,0.1) 70%, transparent 100%)',
            boxShadow: '0 0 120px 40px rgba(255, 170, 50, 0.45)',
            transform: `translateY(${phase >= 3 ? '-20px' : '0px'})`
          }}
        />

        {/* Layer 3: Sunbeam Rays */}
        <div
          className={`absolute inset-0 pointer-events-none transition-opacity duration-3000 ${
            phase >= 1 ? 'opacity-35' : 'opacity-0'
          }`}
          style={{
            background: 'repeating-conic-gradient(from 180deg at 50% 70%, rgba(255, 235, 170, 0.15) 0deg 8deg, transparent 8deg 24deg)'
          }}
        />

        {/* Layer 4: Distant Hills & Trees Silhouette */}
        <svg
          className={`absolute bottom-0 w-full transition-transform duration-5000 ease-out pointer-events-none ${
            phase >= 1 ? 'opacity-90' : 'opacity-0'
          }`}
          style={{
            height: '35%',
            transform: `scale(${phase >= 3 ? 1.08 : 1.0}) translateY(${phase >= 3 ? '15px' : '0px'})`
          }}
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
        >
          <path
            fill="#2c1a24"
            fillOpacity="0.8"
            d="M0,192L60,181.3C120,171,240,149,360,160C480,171,600,213,720,208C840,203,960,149,1080,138.7C1200,128,1320,160,1380,176L1440,192L1440,320L0,320Z"
          />
          <path
            fill="#170c13"
            d="M0,240L80,229.3C160,219,320,197,480,208C640,219,800,261,960,250.7C1120,240,1280,176,1360,144L1440,112L1440,320L0,320Z"
          />
        </svg>

        {/* Layer 5: Indian Neighbourhood Architecture & Trees (Phase 2 & 3) */}
        <div
          className={`absolute bottom-0 inset-x-0 h-2/5 flex items-end justify-between px-8 md:px-24 transition-all duration-4000 ease-out pointer-events-none ${
            phase >= 2 ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-95'
          }`}
        >
          {/* Left: Traditional Veranda & Banyan Tree */}
          <div className="w-1/3 flex flex-col items-start text-amber-950/80 drop-shadow-2xl">
            <div className="text-4xl md:text-6xl mb-2">🌳</div>
            <div className="text-stone-900 font-serif text-xs md:text-sm bg-amber-100/70 px-3 py-1 rounded-lg backdrop-blur-sm border border-amber-900/10">
              {t('intro.birdsWaking', 'Songbirds greeting the morning')}
            </div>
          </div>

          {/* Center: Warm Courtyard & Traditional Roof */}
          <div className="w-1/3 flex flex-col items-center text-center">
            <div className={`transition-all duration-3000 ${phase >= 3 ? 'scale-110 -translate-y-4' : 'scale-95'}`}>
              <div className="text-5xl md:text-7xl mb-1">🏡</div>
              <div className="text-stone-950 font-serif font-bold text-sm md:text-lg bg-amber-50/90 px-4 py-1.5 rounded-full shadow-lg border border-amber-900/20">
                {t('intro.homeGreeting', 'The Warmth of Home')}
              </div>
            </div>
          </div>

          {/* Right: Morning Chai Stall Steam & Courtyard Plants */}
          <div className="w-1/3 flex flex-col items-end text-amber-950/80 drop-shadow-2xl">
            <div className="text-4xl md:text-6xl mb-2">🪔</div>
            <div className="text-stone-900 font-serif text-xs md:text-sm bg-amber-100/70 px-3 py-1 rounded-lg backdrop-blur-sm border border-amber-900/10">
              {t('intro.morningLight', 'Warmth enters through the window')}
            </div>
          </div>
        </div>

        {/* Phase 3 & 4: Welcoming Doorway & Narrative Subtitles */}
        <div className="absolute inset-x-0 bottom-20 md:bottom-28 z-30 flex flex-col items-center px-6 text-center">
          <div
            className={`max-w-2xl p-6 rounded-3xl bg-stone-950/70 backdrop-blur-lg border border-amber-500/30 text-white shadow-2xl transition-all duration-1000 ${
              phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <div className="flex items-center justify-center gap-2 mb-2 text-amber-400">
              <Sparkles className="w-5 h-5 animate-pulse" />
              <h2 className="text-2xl md:text-3xl font-serif font-bold tracking-wide">
                स्मृति • Smriti
              </h2>
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>

            <p className="text-lg md:text-xl font-medium text-amber-100/95 leading-relaxed font-serif">
              {phase === 0 && t('intro.step0', 'The dawn is peaceful and still...')}
              {phase === 1 && t('intro.step1', 'Golden light breaks across the horizon, bringing the warmth of a new day.')}
              {phase === 2 && t('intro.step2', 'A familiar street, gentle morning breeze, and the aroma of morning tea.')}
              {(phase === 3 || phase === 4) && t('intro.step3', 'Welcome home. Welcome to your living sanctuary of memories and care.')}
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={handleComplete}
                className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold text-sm shadow-xl transition-all hover:scale-105 active:scale-95"
              >
                <span>{t('intro.enterHome', 'Step Into Your Home')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
