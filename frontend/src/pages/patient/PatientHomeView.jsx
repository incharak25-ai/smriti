import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import PatientNavShell from '../../components/patient/PatientNavShell';
import Home3DCanvas from '../../components/3d/Home3DCanvas';
import CinematicIntro from '../../components/cinematic/CinematicIntro';
import YesterdayMemoryCard from '../../components/memories/YesterdayMemoryCard';
import DiaryRecorderModal from '../../components/memories/DiaryRecorderModal';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';
import {
  getOrGenerateTodayJourney,
  completeJourneyStep,
  skipJourneyStep
} from '../../services/journeyEngine';
import { getEnvironmentById } from '../../components/3d/environments/environmentRegistry';
import {
  Sun,
  Moon,
  Sunset,
  Play,
  Calendar,
  Pill,
  Coffee,
  BrainCircuit,
  Utensils,
  ChevronRight,
  Check,
  Volume2,
  Compass,
  ShoppingBasket,
  Waves,
  Sparkles,
  Flower2,
  Film,
  SkipForward,
  Mic
} from 'lucide-react';

export default function PatientHomeView() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { activePatient, toggleReminder } = useApp();

  // Active 3D Environment in the Living World
  const [currentEnvironment, setCurrentEnvironment] = useState('home');

  // Cinematic Intro state
  const [showCinematic, setShowCinematic] = useState(() => {
    try {
      const seen = localStorage.getItem('smriti_intro_seen');
      return !seen; // Show only on first arrival, skippable anytime
    } catch (e) {
      return false;
    }
  });

  const [isSpeakingSaathi, setIsSpeakingSaathi] = useState(false);
  const [isDiaryModalOpen, setIsDiaryModalOpen] = useState(false);
  const [memoryRefreshKey, setMemoryRefreshKey] = useState(0);

  // Today's Curated Living World Journey
  const [journey, setJourney] = useState(() => getOrGenerateTodayJourney(activePatient));

  useEffect(() => {
    setJourney(getOrGenerateTodayJourney(activePatient));

    const handleJourneyUpdate = (e) => {
      if (e.detail) setJourney(e.detail);
    };
    window.addEventListener('smriti_journey_updated', handleJourneyUpdate);
    return () => window.removeEventListener('smriti_journey_updated', handleJourneyUpdate);
  }, [activePatient]);

  // Dynamic Unified Local Time Context (Greeting, Atmosphere, Companion Narration)
  const now = new Date();
  const currentHour = now.getHours();

  const timeContext = useMemo(() => {
    const pName = activePatient?.name || 'Ramesh Sharma';
    const envMeta = getEnvironmentById(currentEnvironment);
    const envName = envMeta?.name || 'Sanctuary';

    if (currentHour >= 5 && currentHour < 12) {
      return {
        phase: 'morning',
        greeting: t('home.goodMorning', 'Good Morning'),
        subtitle: currentEnvironment === 'home'
          ? t('home.sanctuaryMorning', 'A peaceful morning in your sanctuary.')
          : `Exploring the morning serenity of ${envName}.`,
        atmosphere: 'morning',
        icon: 'sun',
        saathiGreeting: (lang) => {
          if (currentEnvironment === 'local_market') {
            if (lang === 'hi') return `सुप्रभात ${pName} जी! हम स्थानीय हाट-बाज़ार में हैं। ताज़ा सब्ज़ियों की महक और बाज़ार की चहल-पहल बहुत मनमोहक है।`;
            if (lang === 'as') return `সুপ্ৰভাত ${pName} ডাঙৰীয়া! আমি এতিয়া চিনাকি বজাৰখনত আছোঁ। সতেজ পাচলি আৰু চিনাকি মানুহবোৰ চাই ভাল লাগিছে।`;
            return `Good morning, ${pName}! Welcome to the local market. The fresh produce and friendly morning bustle are so welcoming.`;
          }
          if (currentEnvironment === 'riverside') {
            if (lang === 'hi') return `सुप्रभात ${pName} जी! ब्रह्मपुत्र नदी के किनारे सुबह की ठंडी बयार मन को बहुत शांति देती है।`;
            if (lang === 'as') return `সুপ্ৰভাত ${pName} ডাঙৰীয়া! ব্ৰহ্মপুত্ৰৰ ঘাটত পুৱাৰ শান্ত নদীৰ বতাহে মন জুৰাই তোলে।`;
            return `Good morning, ${pName}! The morning breeze by the Brahmaputra brings quiet peace to our day.`;
          }
          if (lang === 'hi') return `सुप्रभात ${pName} जी! आज आपके आशियाने में एक बहुत सुंदर और शांत सुबह है। आइए साथ में चाय पीते हैं।`;
          if (lang === 'as') return `সুপ্ৰভাত ${pName} ডাঙৰীয়া! আজি দিনটো বৰ শান্ত আৰু ধুনীয়া। আহক, আমি একেলগে চাহ খাওঁ।`;
          return `Good morning, ${pName}! A peaceful morning in your sanctuary. Shall we have some warm tea together?`;
        }
      };
    } else if (currentHour >= 12 && currentHour < 17) {
      return {
        phase: 'afternoon',
        greeting: t('home.goodAfternoon', 'Good Afternoon'),
        subtitle: currentEnvironment === 'home'
          ? t('home.sanctuaryAfternoon', 'A restful afternoon in your sanctuary.')
          : `A pleasant afternoon in ${envName}.`,
        atmosphere: 'afternoon',
        icon: 'sun',
        saathiGreeting: (lang) => {
          if (lang === 'hi') return `शुभ दोपहर ${pName} जी! आशा है आपका दिन शांतिपूर्ण और सुखद बीत रहा है। क्या आप कोई पुरानी याद ताज़ा करना चाहेंगे?`;
          if (lang === 'as') return `শুভ দুপৰীয়া ${pName} ডাঙৰীয়া! আশা কৰোঁ আপোনাৰ দিনটো আৰামদায়ক আৰু শান্তভাৱে পাৰ হৈছে।`;
          return `Good afternoon, ${pName}! Wishing you a peaceful and comfortable afternoon in your sanctuary.`;
        }
      };
    } else if (currentHour >= 17 && currentHour < 21) {
      return {
        phase: 'evening',
        greeting: t('home.goodEvening', 'Good Evening'),
        subtitle: currentEnvironment === 'home'
          ? t('home.sanctuaryEvening', 'A tranquil evening in your sanctuary.')
          : `Sunset tranquility in ${envName}.`,
        atmosphere: 'sunset',
        icon: 'sunset',
        saathiGreeting: (lang) => {
          if (lang === 'hi') return `शुभ संध्या ${pName} जी! शाम का समय बहुत ही शांत और सुखद है। क्या हम कुछ मधुर यादें साझा करें?`;
          if (lang === 'as') return `শুভ সন্ধিয়া ${pName} ডাঙৰীয়া! এয়া বেলি লহিওৱা শান্ত সময়। আহক, আমি পুৰণি ভাল লগা কথাবোৰ মনত পেলাওঁ।`;
          return `Good evening, ${pName}! The evening light brings tranquility to your home. Shall we enjoy some memories together?`;
        }
      };
    } else {
      return {
        phase: 'night',
        greeting: t('home.goodNight', 'Peaceful Night'),
        subtitle: t('home.sanctuaryNight', 'Rest well in the quiet warmth of your sanctuary.'),
        atmosphere: 'night',
        icon: 'moon',
        saathiGreeting: (lang) => {
          if (lang === 'hi') return `शुभ रात्रि ${pName} जी। अब विश्राम का समय है। आप शांति और सुकून से आराम करें।`;
          if (lang === 'as') return `শুভ ৰাত্ৰি ${pName} ডাঙৰীয়া। এতিয়া বিশ্ৰামৰ সময়। আপুনি শান্তভাৱে টোপনি যাওক।`;
          return `Good night, ${pName}. It is time to rest and rejuvenate. Sleep peacefully in the quiet warmth of your sanctuary.`;
        }
      };
    }
  }, [currentHour, activePatient?.name, currentEnvironment, t]);

  const patientName = activePatient?.name || 'Ramesh Sharma';

  // Real reminder acknowledgement that updates patient state
  const handleToggleReminder = (remId, stepId, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (remId && typeof toggleReminder === 'function') {
      toggleReminder(remId);
    }
    if (stepId) {
      completeJourneyStep(stepId);
    }
  };

  const handleSkipStep = (stepId, e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    skipJourneyStep(stepId);
  };

  // Helper for step icons
  const getStepIcon = (step) => {
    if (step.type === 'medication' || step.icon === 'Pill') return Pill;
    if (step.type === 'game' || step.icon === 'BrainCircuit') return BrainCircuit;
    if (step.type === 'memory' || step.icon === 'Film') return Film;
    if (step.environmentId === 'local_market') return ShoppingBasket;
    if (step.environmentId === 'riverside') return Waves;
    if (step.environmentId === 'celebration') return Sparkles;
    if (step.environmentId === 'garden') return Flower2;
    return Coffee;
  };

  // Listen to Saathi button action (Dynamic context-aware speech)
  const handleListenToSaathi = () => {
    const lang = i18n.language || 'en';
    const text = timeContext.saathiGreeting(lang);

    setIsSpeakingSaathi(true);
    speakWithRole({
      text,
      langCode: lang,
      role: 'saathi',
      onStart: () => setIsSpeakingSaathi(true),
      onEnd: () => setIsSpeakingSaathi(false),
      onError: () => setIsSpeakingSaathi(false)
    });
  };

  return (
    <PatientNavShell pageTitle={t('nav.home', 'Home')}>
      {/* Cinematic Intro Sequence (if active) */}
      {showCinematic && (
        <CinematicIntro onComplete={() => setShowCinematic(false)} />
      )}

      {/* ======================================================== */}
      {/* 1. FULL-SCREEN INTERACTIVE 3D ENVIRONMENT (100vw × 100dvh)*/}
      {/* ======================================================== */}
      {!showCinematic && (
        <div className="fixed inset-0 w-full h-full z-0 overflow-hidden pointer-events-auto">
          <Home3DCanvas 
            className="w-full h-full" 
            fullScreen={true}
            atmosphere={timeContext.atmosphere}
            currentEnvironmentId={currentEnvironment}
            onEnvironmentChange={(envId) => setCurrentEnvironment(envId)}
            onOpenCinematic={() => setShowCinematic(true)} 
          />
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. OVERLAY PANELS CONTAINER (Non-blocking full viewport) */}
      {/* ======================================================== */}
      <div className="relative z-10 w-full h-full pointer-events-none p-4 sm:p-6 md:p-10 flex flex-col justify-between overflow-hidden">
        
        {/* Main Row: Left Greeting Panel & Right Daily Journey Panel */}
        <div className="w-full flex flex-col lg:flex-row items-start justify-between gap-6 pt-16 sm:pt-16">
          
          {/* ------------------------------------------------------ */}
          {/* 3. LEFT GREETING PANEL (Translucent Dark Glass)        */}
          {/* ------------------------------------------------------ */}
          <div className="w-full max-w-md pointer-events-auto animate-in fade-in slide-in-from-left-4 duration-300">
            <div className="bg-stone-950/25 sm:bg-stone-950/30 backdrop-blur-md border border-white/10 rounded-t-[52px] rounded-b-[32px] p-7 sm:p-9 shadow-xl text-[#FAF6EE] relative overflow-y-auto max-h-[calc(100vh-11rem)]">
              
              {/* Subtle Warm Ambient Glow Behind */}
              <div className="absolute -top-12 -left-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Time-of-Day Adaptive Celestial Icon */}
              <div className="relative mb-4 flex items-center">
                {timeContext.icon === 'moon' ? (
                  <div className="flex items-center gap-1.5 text-amber-200 drop-shadow-sm">
                    <Moon className="w-7 h-7 stroke-[2.2]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-200 animate-pulse" />
                  </div>
                ) : timeContext.icon === 'sunset' ? (
                  <Sunset className="w-8 h-8 text-amber-400 drop-shadow-sm stroke-[2.2]" />
                ) : (
                  <svg className="w-8 h-8 text-amber-300 drop-shadow-sm" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 21h20" />
                    <path d="M7 21a7 7 0 0 1 14 0" />
                    <path d="M14 8V4" />
                    <path d="M7.5 11.5L5 9" />
                    <path d="M20.5 11.5L23 9" />
                  </svg>
                )}
              </div>

              {/* Greeting & Patient Name */}
              <div className="space-y-1 relative mb-6">
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-serif tracking-tight leading-[1.12] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)] text-[#FAF6EE]">
                  <span className="font-normal">{timeContext.greeting},</span><br />
                  <span className="font-black text-amber-100">{patientName}</span>
                </h1>
                <p className="text-xs sm:text-sm text-stone-100 font-sans font-medium tracking-wide pt-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                  {timeContext.subtitle}
                </p>
              </div>

              {/* Prominent "Listen to Saathi" & "Tell Me About My Day" Action Capsules */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleListenToSaathi}
                  className="inline-flex items-center justify-center gap-3 px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-[#FAF6EE] border border-white/20 backdrop-blur-md font-sans font-semibold text-sm shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer group"
                  title="Listen to companion guidance from Saathi"
                >
                  <div className="w-7 h-7 rounded-full bg-white text-stone-900 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                    {isSpeakingSaathi ? (
                      <Volume2 className="w-4 h-4 text-emerald-600 animate-pulse" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-stone-900 translate-x-0.5 text-stone-900" />
                    )}
                  </div>
                  <span>
                    {isSpeakingSaathi ? t('home.listeningToSaathi', 'Saathi Speaking...') : t('home.listenToSaathi', 'Listen to Saathi')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDiaryModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-full bg-[#C85A32]/90 hover:bg-[#C85A32] text-[#FAF6EE] border border-amber-300/30 backdrop-blur-md font-sans font-bold text-sm shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  title="Record your daily voice or video memory"
                >
                  <Mic className="w-4 h-4 text-amber-200" />
                  <span>Tell Me About My Day</span>
                </button>
              </div>

              {/* Yesterday's Memory Greeting Card */}
              <YesterdayMemoryCard
                variant="glass"
                patientId={activePatient?._id || activePatient?.id || 'default'}
                refreshKey={memoryRefreshKey}
                onOpenTimelineClick={() => navigate('/patient/memory-bank')}
              />
            </div>
          </div>

          {/* ------------------------------------------------------ */}
          {/* 4. RIGHT DAILY JOURNEY PANEL (Personal Living Journey) */}
          {/* ------------------------------------------------------ */}
          <div className="w-full max-w-[380px] pointer-events-auto self-end lg:self-start animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="bg-stone-950/25 sm:bg-stone-950/30 backdrop-blur-md border border-white/10 rounded-[32px] p-6 shadow-xl text-[#FAF6EE] space-y-4">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-1 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-amber-300 stroke-[2.2]" />
                  <h2 className="text-xl font-serif font-black text-[#FAF6EE] tracking-tight drop-shadow-sm">
                    Today's Journey
                  </h2>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-white/10 px-2 py-0.5 rounded-full">
                  Personalized
                </span>
              </div>

              {/* Timeline Container (Curated living world journey steps) */}
              <div className="relative space-y-3 pl-6 before:absolute before:left-2.5 before:top-4 before:bottom-4 before:w-[1px] before:bg-white/15">
                
                {(!journey?.steps || journey.steps.length === 0) ? (
                  <div className="text-xs text-stone-300 italic py-3 text-center">
                    All peaceful for today. Enjoy your sanctuary.
                  </div>
                ) : (
                  journey.steps.slice(0, 5).map((step, idx) => {
                    const isDone = step.status === 'completed';
                    const isSkipped = step.status === 'skipped';
                    const isInProgress = step.status === 'in_progress';
                    const IconComponent = getStepIcon(step);
                    const lang = i18n.language || 'en';
                    const localizedTitle = lang === 'hi' ? (step.titleHi || step.title) : (lang === 'as' ? (step.titleAs || step.title) : step.title);

                    // 1. Next In-Progress Activity (Prominently Highlighted)
                    if (isInProgress) {
                      return (
                        <div key={step.id || idx} className="relative">
                          {/* Timeline dot */}
                          <span className="absolute -left-[19px] top-4 w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-amber-500/30 animate-pulse" />
                          
                          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#ebd09f]/95 via-[#e5bc7d]/95 to-[#d8a768]/95 text-[#331c10] shadow-md ring-1 ring-amber-400/40 flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-[#331c10]/10 flex items-center justify-center shrink-0">
                                  <IconComponent className="w-4 h-4 text-[#331c10]" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs sm:text-sm font-bold truncate text-[#331c10]">
                                    {localizedTitle}
                                  </div>
                                  <div className="text-[11px] text-[#4d2f1b] font-medium truncate">
                                    {step.timeSlot} • {step.type === 'medication' ? 'Prescribed Care' : 'Suggested Activity'}
                                  </div>
                                </div>
                              </div>

                              {/* Skip Action */}
                              <button
                                type="button"
                                onClick={(e) => handleSkipStep(step.id, e)}
                                className="text-[10px] text-[#6b3d1f] hover:text-[#331c10] underline shrink-0 cursor-pointer"
                                title="Skip this activity for now"
                              >
                                Skip
                              </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 pt-1 border-t border-[#331c10]/10">
                              {step.type === 'medication' ? (
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleReminder(step.reminderId, step.id, e)}
                                  className="w-full py-1.5 rounded-xl font-bold text-xs bg-[#9e4624] hover:bg-[#883a1b] text-white shadow-sm transition-transform active:scale-95 cursor-pointer text-center"
                                >
                                  Take Now
                                </button>
                              ) : step.targetRoute ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      if (step.environmentId && step.environmentId !== currentEnvironment) {
                                        setCurrentEnvironment(step.environmentId);
                                      }
                                    } catch (e) {
                                      console.warn('[PatientHomeView] Environment transition error:', e);
                                    }
                                    navigate(step.targetRoute);
                                  }}
                                  className="w-full py-1.5 rounded-xl font-bold text-xs bg-[#9e4624] hover:bg-[#883a1b] text-white shadow-sm transition-transform active:scale-95 cursor-pointer text-center"
                                >
                                  Begin Activity
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    if (step.environmentId && step.environmentId !== currentEnvironment) {
                                      setCurrentEnvironment(step.environmentId);
                                    }
                                    completeJourneyStep(step.id);
                                  }}
                                  className="w-full py-1.5 rounded-xl font-bold text-xs bg-[#9e4624] hover:bg-[#883a1b] text-white shadow-sm transition-transform active:scale-95 cursor-pointer text-center"
                                >
                                  {step.environmentId !== currentEnvironment ? `Enter ${step.environmentId}` : 'Enjoy Moment'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // 2. Completed Activity (Subtle state)
                    if (isDone) {
                      return (
                        <div key={step.id || idx} className="relative flex items-center justify-between gap-3 py-1 opacity-60">
                          {/* Timeline dot */}
                          <span className="absolute -left-[19px] top-2.5 w-2 h-2 rounded-full bg-emerald-400 ring-4 ring-stone-950/60" />
                          
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-300 flex items-center justify-center shrink-0">
                              <IconComponent className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-medium text-stone-300 line-through truncate">
                                {localizedTitle}
                              </div>
                              <div className="text-[10px] text-stone-400">
                                Completed • {step.timeSlot}
                              </div>
                            </div>
                          </div>

                          <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3] shrink-0" />
                        </div>
                      );
                    }

                    // 3. Skipped Activity
                    if (isSkipped) {
                      return (
                        <div key={step.id || idx} className="relative flex items-center justify-between gap-3 py-1 opacity-45">
                          <span className="absolute -left-[19px] top-2.5 w-2 h-2 rounded-full bg-stone-500 ring-4 ring-stone-950/60" />
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-white/5 text-stone-400 flex items-center justify-center shrink-0">
                              <IconComponent className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-stone-400 line-through truncate">
                                {localizedTitle}
                              </div>
                              <div className="text-[10px] text-stone-500">
                                Skipped
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    // 4. Upcoming Activity
                    return (
                      <div 
                        key={step.id || idx}
                        onClick={() => {
                          if (step.environmentId && step.environmentId !== currentEnvironment) {
                            setCurrentEnvironment(step.environmentId);
                          }
                          if (step.targetRoute) navigate(step.targetRoute);
                        }}
                        className="relative flex items-center justify-between gap-3 py-1 cursor-pointer group"
                        title={localizedTitle}
                      >
                        {/* Timeline dot */}
                        <span className="absolute -left-[19px] top-2.5 w-2 h-2 rounded-full bg-stone-400 ring-4 ring-stone-950/60" />
                        
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-amber-500/20 flex items-center justify-center shrink-0 text-stone-200 group-hover:text-amber-300 transition-colors">
                            <IconComponent className="w-3.5 h-3.5 text-stone-200 group-hover:text-amber-300" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-[#FAF6EE] group-hover:text-amber-200 transition-colors truncate">
                              {localizedTitle}
                            </div>
                            <div className="text-[11px] text-stone-300">
                              {step.timeSlot}
                            </div>
                          </div>
                        </div>

                        {step.environmentId && step.environmentId !== 'home' && (
                          <span className="text-[10px] text-amber-300/80 uppercase font-semibold shrink-0">
                            {step.environmentId}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}

              </div>

              {/* View Full Schedule Link */}
              <div className="pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => navigate('/patient/reminders')}
                  className="w-full flex items-center justify-center gap-1.5 text-xs sm:text-sm font-serif font-bold text-[#FAF6EE] hover:text-amber-200 transition-colors py-1 cursor-pointer"
                >
                  <span>View Full Schedule & Reminders</span>
                  <ChevronRight className="w-4 h-4 text-amber-300" />
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Tell Me About My Day Recorder Modal */}
      <DiaryRecorderModal
        isOpen={isDiaryModalOpen}
        initialMode="voice"
        patientId={activePatient?._id || activePatient?.id || 'default'}
        onClose={() => setIsDiaryModalOpen(false)}
        onSaved={() => setMemoryRefreshKey(prev => prev + 1)}
        onViewMemories={() => navigate('/patient/memory-bank')}
      />
    </PatientNavShell>
  );
}
