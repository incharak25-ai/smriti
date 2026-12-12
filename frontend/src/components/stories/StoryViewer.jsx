import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';
import confetti from 'canvas-confetti';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Mic,
  MicOff,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  Heart,
  ShieldCheck,
  ChevronRight,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

export default function StoryViewer({ story, onClose }) {
  const { t, i18n } = useTranslation();

  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activePromptIndex, setActivePromptIndex] = useState(0);
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [savedMemories, setSavedMemories] = useState([]);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showFactSheet, setShowFactSheet] = useState(false);
  const [askedQuestion, setAskedQuestion] = useState(null);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('original'); // 'original' | 'reconstruction'
  const [isPlayingVoiceNote, setIsPlayingVoiceNote] = useState(false);

  const handlePlayFamilyVoiceNote = (vn) => {
    if (!vn) return;
    stopVoiceSpeech();
    setIsPlayingVoiceNote(true);
    setIsSpeaking(true);
    const lang = i18n.language || 'en';
    speakWithRole({
      text: `${vn.author} says: "${vn.message}"`,
      langCode: lang,
      role: 'narrator',
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        setIsPlayingVoiceNote(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setIsPlayingVoiceNote(false);
      }
    });
  };

  const activeNarrative = (i18n.language === 'hi' && story.hindiNarrative)
    ? story.hindiNarrative
    : (i18n.language === 'as' && story.assameseNarrative)
    ? story.assameseNarrative
    : story.narrative;

  const activeTitle = (i18n.language === 'hi' && story.hindiTitle)
    ? story.hindiTitle
    : (i18n.language === 'as' && story.assameseTitle)
    ? story.assameseTitle
    : story.title;

  // Load existing recorded memories for this story
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`smriti_story_memories_${story.id}`);
      if (stored) {
        setSavedMemories(JSON.parse(stored));
      }
    } catch (e) {}
  }, [story.id]);

  // Autoplay narration on mount
  useEffect(() => {
    handlePlayNarration();
    return () => stopVoiceSpeech();
  }, [story, i18n.language]);

  // Ken Burns subtle animation loop
  useEffect(() => {
    let frameId;
    let startTime = Date.now();

    function updateKenBurns() {
      const elapsed = (Date.now() - startTime) / 1000;
      // Gentle cyclical pan & zoom
      const panX = Math.sin(elapsed * 0.15) * 15;
      const panY = Math.cos(elapsed * 0.12) * 10;
      setPanPosition({ x: panX, y: panY });
      frameId = requestAnimationFrame(updateKenBurns);
    }

    frameId = requestAnimationFrame(updateKenBurns);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const handlePlayNarration = () => {
    stopVoiceSpeech();
    setIsPlaying(true);
    setIsSpeaking(true);

    const lang = i18n.language || 'en';
    speakWithRole({
      text: `${activeTitle}. ${activeNarrative}`,
      langCode: lang,
      role: 'narrator',
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        setIsPlaying(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setIsPlaying(false);
      }
    });
  };

  const handlePauseNarration = () => {
    stopVoiceSpeech();
    setIsSpeaking(false);
    setIsPlaying(false);
  };

  const handleSpeakPrompt = (promptText) => {
    stopVoiceSpeech();
    const lang = i18n.language || 'en';
    speakWithRole({ text: promptText, langCode: lang, role: 'narrator' });
  };

  // Web Speech API for Elder Verbal Recollection
  const handleStartSpeechRec = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(t('stories.speechNotSupported', 'Speech recognition is not supported in this browser. Please use Google Chrome.'));
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = i18n.language === 'hi' ? 'hi-IN' : (i18n.language === 'as' ? 'as-IN' : 'en-IN');

      recognition.onstart = () => setIsListeningSpeech(true);
      recognition.onresult = (evt) => {
        const transcript = Array.from(evt.results).map(r => r[0].transcript).join('');
        setSpokenText(transcript);
      };
      recognition.onerror = () => setIsListeningSpeech(false);
      recognition.onend = () => {
        setIsListeningSpeech(false);
      };
      recognition.start();
    } catch (e) {
      setIsListeningSpeech(false);
    }
  };

  const handleSaveSpokenMemory = () => {
    if (!spokenText.trim()) return;

    const newEntry = {
      id: Date.now().toString(),
      text: spokenText.trim(),
      timestamp: new Date().toLocaleDateString(),
      promptRef: story.reflectionPrompts[activePromptIndex]
    };

    const updated = [newEntry, ...savedMemories];
    setSavedMemories(updated);
    try {
      localStorage.setItem(`smriti_story_memories_${story.id}`, JSON.stringify(updated));
    } catch (e) {}

    setSpokenText('');
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });

    // Companion praise
    const praise = i18n.language === 'hi'
      ? 'आपकी यह प्यारी याद हमने सहेज ली है। धन्यवाद!'
      : 'What a beautiful memory! We have saved it into your family album.';
    speakLocalized({ text: praise, langCode: i18n.language || 'en', rate: 0.9 });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/95 flex flex-col items-center justify-start p-4 md:p-8 animate-fade-in backdrop-blur-md">
      {/* Top Navbar */}
      <div className="w-full max-w-5xl flex items-center justify-between pb-4 border-b border-white/10 text-white">
        <button
          onClick={() => {
            stopSpeech();
            onClose();
          }}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('stories.backToStories', 'All Stories')}</span>
        </button>

        <div className="text-center hidden sm:block">
          <span className="text-xs uppercase tracking-widest text-amber-400 font-bold">
            {story.era} • {story.location}
          </span>
          <h2 className="text-lg font-serif font-bold text-white truncate max-w-md">
            {activeTitle}
          </h2>
        </div>

        <button
          onClick={() => setShowFactSheet(!showFactSheet)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-medium text-xs border border-amber-500/30 transition-all"
        >
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          <span>{t('stories.sourceTruth', 'Family Source')}</span>
        </button>
      </div>

      {/* Main Cinematic Content Container */}
      <div className="w-full max-w-5xl my-6 flex flex-col lg:flex-row gap-6 items-start">
        {/* Left: Illustrated / Archival Photograph Stage */}
        <div className="w-full lg:w-3/5 flex flex-col gap-4">
          <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-stone-900 border-2 border-amber-500/20 shadow-2xl group">
            {/* Visual Photo / Scene Canvas */}
            <div
              className="w-full h-full transition-transform duration-700 ease-out flex items-center justify-center bg-gradient-to-br from-amber-950/80 via-stone-900 to-amber-900/60"
              style={{
                transform: `scale(${zoomLevel * 1.06}) translate(${panPosition.x}px, ${panPosition.y}px)`
              }}
            >
              {story.coverImage || story.photoUrl ? (
                <img
                  src={story.coverImage || story.photoUrl}
                  alt={activeTitle}
                  className="w-full h-full object-cover select-none transition-transform duration-500"
                />
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center p-8 text-center text-amber-100 select-none">
                  <div className="text-8xl md:text-9xl mb-4 drop-shadow-2xl animate-pulse">
                    {story.fallbackEmoji || '📸'}
                  </div>
                  <div className="bg-stone-950/70 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/20 max-w-sm">
                    <p className="font-serif text-base md:text-lg font-bold text-amber-200">
                      {activeTitle}
                    </p>
                    <p className="text-xs text-amber-300/80 mt-1">
                      {story.year} • {story.location}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Subtle Vignette & Warm Morning Film Grain Overlay */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-stone-950 via-transparent to-stone-950/30" />

            {/* Zoom Controls */}
            <div className="absolute top-4 right-4 flex items-center gap-1.5 p-1 rounded-xl bg-stone-950/80 backdrop-blur-md border border-white/10 text-white">
              <button
                onClick={() => setZoomLevel(prev => Math.min(prev + 0.25, 2.0))}
                className="p-1.5 rounded-lg hover:bg-white/20"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel(prev => Math.max(prev - 0.25, 1.0))}
                className="p-1.5 rounded-lg hover:bg-white/20"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>

            {/* Top Status & Archival Badge */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-950/85 backdrop-blur-md text-xs border border-white/10 text-emerald-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-bold">
                  {viewMode === 'original' && (story.coverImage || story.photoUrl)
                    ? 'Original Family Photograph'
                    : 'Artistic Reconstruction (AI Visualization)'}
                </span>
              </div>

              {story.artisticReconstructionUrl && (story.coverImage || story.photoUrl) && (
                <button
                  type="button"
                  onClick={() => setViewMode(prev => prev === 'original' ? 'reconstruction' : 'original')}
                  className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-[11px] font-semibold border border-white/20 transition-all cursor-pointer"
                >
                  {viewMode === 'original' ? 'View Artistic Scene' : 'View Original Photo'}
                </button>
              )}
            </div>

            {/* Contributor Tag */}
            <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-950/85 backdrop-blur-md text-xs text-amber-200 border border-white/10">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>{story.contributor}</span>
            </div>
          </div>

          {/* Family Voice Recording Player (Listen to real relative's voice) */}
          {story.voiceNote && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/70 via-stone-900/90 to-amber-950/70 border border-rose-400/30 backdrop-blur-md text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl animate-in fade-in">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0 border border-rose-400/40">
                  <Mic className="w-5 h-5 text-rose-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs sm:text-sm text-amber-200 truncate">
                      Voice Note from {story.voiceNote.author} ({story.voiceNote.relation})
                    </span>
                    <span className="text-[10px] text-stone-300/80 shrink-0">
                      • {story.voiceNote.duration}
                    </span>
                  </div>
                  <p className="text-xs text-stone-200 italic truncate mt-0.5">
                    "{story.voiceNote.message}"
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handlePlayFamilyVoiceNote(story.voiceNote)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-md transition-all active:scale-95 shrink-0 flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isPlayingVoiceNote ? 'Listening...' : 'Hear Message'}</span>
              </button>
            </div>
          )}

          {/* Narration Controls Strip */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-white">
            <div className="flex items-center gap-3">
              <button
                onClick={isPlaying ? handlePauseNarration : handlePlayNarration}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm shadow-lg transition-all active:scale-95"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? t('stories.pause', 'Pause Story') : t('stories.play', 'Listen to Story')}</span>
              </button>

              <button
                onClick={handlePlayNarration}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all"
                title="Replay Story"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-amber-300">
              {isSpeaking && <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />}
              <span>{isSpeaking ? t('stories.narrating', 'Story Narrator (Natural Voice)') : t('stories.narrationPaused', 'Ready')}</span>
            </div>
          </div>
        </div>

        {/* Right: Story Narrative & Elder Verbal Interaction */}
        <div className="w-full lg:w-2/5 flex flex-col gap-4">
          {/* Family Quote & Story Narrative Text */}
          <div className="p-6 rounded-3xl bg-[#FFFDF9] text-stone-900 border border-amber-900/15 shadow-xl space-y-4">
            <div className="border-l-4 border-amber-500 pl-4 py-1 italic font-serif text-stone-700 text-sm">
              {story.familyQuote}
            </div>

            <div className="max-h-60 overflow-y-auto pr-2 text-stone-800 text-sm md:text-base leading-relaxed space-y-3 font-sans">
              <p>{activeNarrative}</p>
            </div>
          </div>

          {/* Reflection Prompts & Microphone Recollection */}
          <div className="p-6 rounded-3xl bg-amber-950/70 border border-amber-500/30 backdrop-blur-lg text-white shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>{t('stories.memoryPrompt', 'Gentle Memory Prompt')}</span>
              </div>
              <span className="text-xs text-amber-300">
                {activePromptIndex + 1} / {story.reflectionPrompts.length}
              </span>
            </div>

            <p className="text-base md:text-lg font-serif italic text-amber-100 font-medium">
              "{story.reflectionPrompts[activePromptIndex]}"
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleSpeakPrompt(story.reflectionPrompts[activePromptIndex])}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-amber-200 transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{t('stories.hearQuestion', 'Hear Question')}</span>
              </button>

              <button
                onClick={() => setActivePromptIndex((activePromptIndex + 1) % story.reflectionPrompts.length)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-amber-200 transition-colors ml-auto"
              >
                <span>{t('stories.nextQuestion', 'Next')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Speech Recording for Elder */}
            <div className="pt-3 border-t border-white/15 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-300 font-medium">
                  {t('stories.shareYourRecollection', 'Speak your memory to your family:')}
                </span>

                <button
                  onClick={handleStartSpeechRec}
                  disabled={isListeningSpeech}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow ${
                    isListeningSpeech
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                  }`}
                >
                  {isListeningSpeech ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>{t('stories.listening', 'Listening...')}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-stone-950" />
                      <span>{t('stories.speakMemory', 'Speak Memory')}</span>
                    </>
                  )}
                </button>
              </div>

              {spokenText && (
                <div className="p-3 rounded-2xl bg-stone-900 border border-amber-500/40 text-xs md:text-sm text-amber-100 italic space-y-2">
                  <p>"{spokenText}"</p>
                  <button
                    onClick={handleSaveSpokenMemory}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('stories.saveMemoryToAlbum', 'Save to Family Album')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Saved Memories Log */}
            {savedMemories.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                  {t('stories.recordedTitle', 'Your Spoken Memories for this Story:')}
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {savedMemories.map((m, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-white/10 text-xs text-amber-100">
                      <p className="italic">"{m.text}"</p>
                      <span className="text-[10px] text-stone-400 mt-1 block">
                        Recorded on {m.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Family Source Truth Modal */}
      {showFactSheet && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#FFFDF9] text-stone-900 border border-amber-900/20 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-lg text-stone-900 font-serif">
                  {t('stories.verifiedFamilySource', 'Verified Family Source')}
                </h3>
              </div>
              <button
                onClick={() => setShowFactSheet(false)}
                className="text-stone-400 hover:text-stone-700 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="text-xs md:text-sm text-stone-700 space-y-2">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950">
                <strong>{t('stories.ethicalNotice', 'Anchored in Truth:')}</strong>
                <p className="mt-1 text-xs text-stone-600">
                  {t('stories.ethicalNoticeBody', 'Smriti uses only verified source materials provided by your family and caregivers. No facts or personal events are invented.')}
                </p>
              </div>

              <div>
                <strong>{t('stories.contributorLabel', 'Contributor:')}</strong> {story.contributor}
              </div>
              <div>
                <strong>{t('stories.dateLabel', 'Date & Era:')}</strong> {story.year} ({story.era})
              </div>
              <div>
                <strong>{t('stories.locationLabel', 'Location:')}</strong> {story.location}
              </div>

              {story.verifiedFacts && (
                <div className="mt-3 p-3 rounded-2xl bg-stone-100 text-xs space-y-1">
                  <span className="font-bold text-stone-800 block mb-1">
                    {t('stories.familyDetailsProvided', 'Family Details on Record:')}
                  </span>
                  {Object.entries(story.verifiedFacts).map(([k, v]) => (
                    <div key={k} className="flex items-start gap-2">
                      <span className="text-stone-500 capitalize">{k}:</span>
                      <span className="font-semibold text-stone-800">
                        {Array.isArray(v) ? v.join(', ') : v}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowFactSheet(false)}
              className="w-full py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm transition-colors"
            >
              {t('common.close', 'Close')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
