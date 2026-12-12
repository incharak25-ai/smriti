import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Volume2,
  Mic,
  Video,
  CalendarHeart,
  ChevronRight
} from 'lucide-react';
import { fetchYesterdayMemoryGreetingApi } from '../../services/api';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';

export default function YesterdayMemoryCard({
  patientId,
  variant = 'light', // 'light' (Memory Bank page) | 'glass' (3D Home View)
  onRecordClick,
  onOpenTimelineClick,
  refreshKey = 0
}) {
  const { i18n } = useTranslation();
  const lang = i18n.language || 'en';

  const [greetingData, setGreetingData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!patientId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    fetchYesterdayMemoryGreetingApi(patientId, lang)
      .then(data => {
        if (mounted) {
          setGreetingData(data);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.warn('[YesterdayMemoryCard] Could not load greeting:', err.message);
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [patientId, lang, refreshKey]);

  const handleSpeak = () => {
    if (!greetingData?.greetingText) return;
    if (isSpeaking) {
      stopVoiceSpeech();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakWithRole({
      text: greetingData.greetingText,
      langCode: lang,
      role: 'saathi',
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  };

  if (isLoading && !greetingData) {
    return (
      <div
        className={
          variant === 'glass'
            ? 'rounded-2xl bg-stone-950/35 border border-white/15 p-4 text-xs text-stone-300 animate-pulse'
            : 'rounded-3xl bg-amber-50/70 border border-amber-200 p-6 text-sm text-stone-500 animate-pulse'
        }
      >
        Recalling yesterday's memory greeting...
      </div>
    );
  }

  if (!greetingData) return null;

  const people = greetingData.yesterdaySummary?.peopleMentioned || [];
  const mood = greetingData.yesterdaySummary?.mood || greetingData.latestEntry?.mood;

  if (variant === 'glass') {
    return (
      <div className="mt-4 rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-200 text-xs font-bold uppercase tracking-wider">
            <CalendarHeart className="w-4 h-4 text-amber-300" />
            <span>{greetingData.greetingHeadline}</span>
          </div>
          {mood && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30">
              {mood}
            </span>
          )}
        </div>

        <p className="text-xs sm:text-sm text-[#FAF6EE]/95 leading-relaxed">
          {greetingData.greetingText}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleSpeak}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold border border-white/20 cursor-pointer transition-all"
          >
            <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'text-emerald-300 animate-pulse' : 'text-amber-300'}`} />
            <span>{isSpeaking ? 'Listening...' : "Hear Yesterday's Memory"}</span>
          </button>

          {onOpenTimelineClick && (
            <button
              type="button"
              onClick={onOpenTimelineClick}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#C85A32]/90 hover:bg-[#C85A32] text-white text-xs font-bold cursor-pointer transition-all"
            >
              <span>Memory Bank</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#FFF9EE] via-[#FDFBF7] to-amber-50/70 border border-amber-900/15 shadow-sm p-6 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#C85A32]/10 border border-[#C85A32]/25 text-[#C85A32] flex items-center justify-center shrink-0">
            <CalendarHeart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C85A32]">
                {greetingData.hasYesterdayMemory ? `Memory from ${greetingData.yesterdayKey}` : 'Memory Continuity'}
              </span>
              {mood && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300/60">
                  {mood}
                </span>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-serif font-black text-stone-900">
              {greetingData.greetingHeadline}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSpeak}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold shadow-sm cursor-pointer transition-all active:scale-95"
        >
          <Volume2 className={`w-4 h-4 ${isSpeaking ? 'text-emerald-400 animate-pulse' : 'text-amber-300'}`} />
          <span>{isSpeaking ? 'Speaking...' : 'Listen to Greeting'}</span>
        </button>
      </div>

      <p className="text-stone-800 text-sm sm:text-base leading-relaxed font-sans bg-white/80 p-4 rounded-2xl border border-amber-900/10">
        {greetingData.greetingText}
      </p>

      {people.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-stone-500 font-semibold">Remembered yesterday:</span>
          {people.map(person => (
            <span
              key={person}
              className="px-2.5 py-1 rounded-full bg-amber-100/80 text-amber-950 font-bold border border-amber-300/50"
            >
              {person}
            </span>
          ))}
        </div>
      )}

      {(onRecordClick || onOpenTimelineClick) && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {onRecordClick && (
            <>
              <button
                type="button"
                onClick={() => onRecordClick('voice')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#C85A32] hover:bg-[#A03E18] text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition-all active:scale-95"
              >
                <Mic className="w-4 h-4" />
                <span>Record Today's Voice Diary</span>
              </button>
              <button
                type="button"
                onClick={() => onRecordClick('video')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-stone-800 hover:bg-stone-900 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition-all active:scale-95"
              >
                <Video className="w-4 h-4 text-amber-300" />
                <span>Record Video Diary</span>
              </button>
            </>
          )}
          {onOpenTimelineClick && (
            <button
              type="button"
              onClick={onOpenTimelineClick}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white hover:bg-amber-50 text-stone-800 border border-stone-300 text-xs sm:text-sm font-bold cursor-pointer transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#C85A32]" />
              <span>Browse Timeline</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
