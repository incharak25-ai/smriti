import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Volume2, 
  Pause, 
  Play, 
  RotateCcw, 
  X, 
  Sparkles,
  Loader2
} from 'lucide-react';
import { 
  getVoiceSettings, 
  pauseVoiceSpeech, 
  resumeVoiceSpeech, 
  replayLastSpoken, 
  stopVoiceSpeech, 
  VOICE_ROLES 
} from '../../utils/voiceEngine';

export default function SpeechSubtitlesBar() {
  const { t } = useTranslation();
  const [subtitleData, setSubtitleData] = useState({
    text: '',
    role: 'saathi',
    isPlaying: false,
    isLoading: false,
    offlineNotice: false
  });
  const [settings, setSettings] = useState(getVoiceSettings);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const handleSubtitle = (e) => {
      if (e.detail) {
        setSubtitleData({
          text: e.detail.text || '',
          role: e.detail.role || 'saathi',
          isPlaying: !!e.detail.isPlaying,
          isLoading: !!e.detail.isLoading,
          offlineNotice: !!e.detail.offlineNotice
        });
        setIsPaused(!e.detail.isPlaying && !e.detail.isLoading && !!e.detail.text);
      }
    };

    const handleSettingsChange = (e) => {
      if (e.detail) {
        setSettings(e.detail);
      }
    };

    window.addEventListener('smriti_speech_subtitle', handleSubtitle);
    window.addEventListener('smriti_voice_settings_changed', handleSettingsChange);

    return () => {
      window.removeEventListener('smriti_speech_subtitle', handleSubtitle);
      window.removeEventListener('smriti_voice_settings_changed', handleSettingsChange);
    };
  }, []);

  if (!subtitleData.text || !settings.subtitlesEnabled) {
    return null;
  }

  const roleConfig = VOICE_ROLES[subtitleData.role] || VOICE_ROLES.saathi;
  const roleName = subtitleData.role === 'narrator'
    ? '📖 Story Narrator'
    : subtitleData.role === 'reminder'
    ? '🌿 Daily Reminder'
    : '🌸 Saathi';

  const handleTogglePlayPause = () => {
    if (subtitleData.isPlaying) {
      pauseVoiceSpeech();
      setIsPaused(true);
    } else {
      resumeVoiceSpeech();
      setIsPaused(false);
    }
  };

  const handleReplay = () => {
    replayLastSpoken();
    setIsPaused(false);
  };

  const handleDismiss = () => {
    stopVoiceSpeech();
    setSubtitleData({ text: '', role: 'saathi', isPlaying: false });
  };

  return (
    <aside 
      aria-label="Voice Subtitles"
      className="fixed bottom-24 md:bottom-20 left-4 right-4 max-w-2xl mx-auto z-40 animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      <div className="p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-[#FAF6EE]/96 backdrop-blur-xl border border-amber-900/20 shadow-2xl text-stone-900 flex items-center justify-between gap-3">
        {/* Role badge and text */}
        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-amber-600/15 text-amber-800 flex items-center justify-center shrink-0 border border-amber-600/25 mt-0.5 sm:mt-0">
            {subtitleData.isLoading ? (
              <Loader2 className="w-4 h-4 text-amber-700 animate-spin" />
            ) : subtitleData.isPlaying ? (
              <Volume2 className="w-4 h-4 text-amber-700 animate-pulse" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-700" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-900/80 bg-amber-100/80 px-2 py-0.5 rounded-full border border-amber-200/60">
                {roleName}
              </span>
              {subtitleData.isLoading ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Preparing voice...
                </span>
              ) : subtitleData.isPlaying ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Speaking
                </span>
              ) : subtitleData.offlineNotice ? (
                <span className="text-[10px] font-medium text-amber-800/80 italic">
                  (Audio unavailable offline for Assamese)
                </span>
              ) : null}
            </div>
            <p className="text-xs sm:text-sm font-serif text-stone-800 line-clamp-2 leading-snug">
              "{subtitleData.text}"
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlayPause}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-amber-900/15 flex items-center justify-center shadow-xs transition-transform active:scale-95"
            title={subtitleData.isPlaying ? t('voice.pause', 'Pause Voice') : t('voice.resume', 'Resume Voice')}
          >
            {subtitleData.isPlaying ? (
              <Pause className="w-4 h-4 fill-stone-700" />
            ) : (
              <Play className="w-4 h-4 fill-stone-700 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-amber-900/15 flex items-center justify-center shadow-xs transition-transform active:scale-95"
            title={t('voice.replay', 'Replay')}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-transparent hover:bg-stone-200/60 text-stone-500 hover:text-stone-800 flex items-center justify-center transition-colors"
            title={t('common.close', 'Dismiss')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
