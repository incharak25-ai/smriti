import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Volume2, 
  Sparkles, 
  X, 
  Check, 
  Play, 
  Sliders, 
  MessageSquare, 
  Heart, 
  BookOpen, 
  Bell 
} from 'lucide-react';
import { 
  getVoiceSettings, 
  saveVoiceSettings, 
  speakWithRole, 
  stopVoiceSpeech, 
  VOICE_ROLES 
} from '../../utils/voiceEngine';

export default function VoiceSettingsModal({ isOpen, onClose }) {
  const { t, i18n } = useTranslation();
  const [settings, setSettings] = useState(getVoiceSettings);
  const [previewingRole, setPreviewingRole] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setSettings(getVoiceSettings());
    } else {
      stopVoiceSpeech();
      setPreviewingRole(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentLang = i18n.language || 'en';

  const handleRoleSelect = (roleKey) => {
    const updated = { ...settings, role: roleKey };
    setSettings(updated);
    saveVoiceSettings(updated);
  };

  const handleSpeedChange = (speedVal) => {
    const updated = { ...settings, speed: speedVal };
    setSettings(updated);
    saveVoiceSettings(updated);
  };

  const handleVolumeChange = (volVal) => {
    const updated = { ...settings, volume: volVal };
    setSettings(updated);
    saveVoiceSettings(updated);
  };

  const handleToggleSubtitles = () => {
    const updated = { ...settings, subtitlesEnabled: !settings.subtitlesEnabled };
    setSettings(updated);
    saveVoiceSettings(updated);
  };

  const handleTestVoice = async (roleKey, e) => {
    if (e) e.stopPropagation();
    setPreviewingRole(roleKey);

    let sampleText = '';
    if (roleKey === 'saathi') {
      sampleText = currentLang === 'hi'
        ? 'नमस्ते जी, आपका दिन मंगलमय हो। आपकी चाय तैयार है और आज का मौसम बहुत सुहाना है।'
        : currentLang === 'as'
        ? 'নমস্কাৰ, আপোনাৰ দিনটো শুভ হওক। আজিৰ পুৱাটো বৰ সুন্দৰ।'
        : 'Good morning! It is wonderful to spend another peaceful day with you in our sanctuary.';
    } else if (roleKey === 'narrator') {
      sampleText = currentLang === 'hi'
        ? 'बरसों पहले, जब ब्रह्मपुत्र की लहरों पर सुनहरी धूप खिलती थी, जोरहाट के उस पुराने आंगन में शहनाई गूंज उठी थी।'
        : currentLang === 'as'
        ? 'বহু বছৰ আগতে, সেই পুৰণি চোতালখনত সকলোৱে মিলি বিহুৰ আনন্দ উপভোগ কৰিছিল।'
        : 'Many years ago, beside the golden Brahmaputra waters, family gathered beneath the courtyard banyan tree.';
    } else {
      sampleText = currentLang === 'hi'
        ? 'कृपया ध्यान दें, नाश्ते के बाद आपकी रक्तचाप की गोली का समय हो गया है। एक घूंट गुनगुने पानी के साथ ले लीजिए।'
        : currentLang === 'as'
        ? 'অনুগ্ৰহ কৰি মনত ৰাখিব, এতিয়া আপোনাৰ পুৱাৰ ঔষধ খোৱাৰ সময় হৈছে।'
        : 'Gentle reminder: It is time for your morning medication with a glass of warm water.';
    }

    await speakWithRole({
      text: sampleText,
      role: roleKey,
      langCode: currentLang,
      bypassCache: true
    });
    setPreviewingRole(null);
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-[#FDFBF7] rounded-3xl border border-amber-900/20 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-900/10 via-amber-800/5 to-transparent px-6 py-5 border-b border-amber-900/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C85A32]/15 text-[#C85A32] flex items-center justify-center border border-[#C85A32]/25">
              <Volume2 className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl font-serif font-black text-stone-900">
                {t('voice.settingsTitle', 'Voice & Companion Acoustics')}
              </h2>
              <p className="text-xs text-stone-600">
                {t('voice.settingsSubtitle', 'Personalized neural narration, speaking rate, and live subtitles')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Architecture & Provider Transparency Badge */}
          <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-amber-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#C85A32]" />
                <span>Voice Architecture & Providers</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 font-mono text-[10px] font-bold">
                Bhashini + Fallback
              </span>
            </div>
            <p className="text-[11px] text-stone-600 leading-snug">
              Primary: <strong>Bhashini Indic TTS</strong> (Government of India NLTM) supporting authentic Assamese, Hindi, and Indian English. Fallback: Local system speech synthesis with calibrated adult prosody.
            </p>
            <p className="text-[10px] text-stone-500 italic flex items-center gap-1 pt-0.5">
              <span>🔒 Ethical Guarantee: No real family member's voice is ever cloned without explicit consent.</span>
            </p>
          </div>

          {/* 1. Voice Role Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#C85A32]" />
                <span>{t('voice.selectRoleLabel', 'Active Voice Role')}</span>
              </label>
              <span className="text-[11px] text-stone-500 font-medium">
                Calibrated Adult Prosody
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  id: 'saathi',
                  title: 'Saathi (Companion)',
                  indicTitle: currentLang === 'hi' ? 'साथी' : currentLang === 'as' ? 'সাৰথি' : 'Saathi',
                  desc: 'Natural, warm, friendly adult companion. Calm and emotionally reassuring.',
                  icon: Heart,
                  badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300'
                },
                {
                  id: 'narrator',
                  title: 'Story Narrator',
                  indicTitle: currentLang === 'hi' ? 'कथा वाचक' : currentLang === 'as' ? 'কাহিনীকাৰ' : 'Narrator',
                  desc: 'Expressive, natural adult storyteller with appropriate dramatic pauses and warmth.',
                  icon: BookOpen,
                  badgeColor: 'bg-amber-100 text-amber-900 border-amber-300'
                },
                {
                  id: 'reminder',
                  title: 'Daily Reminder',
                  indicTitle: currentLang === 'hi' ? 'दैनिक स्मरण' : currentLang === 'as' ? 'দৈনন্দিন সোঁৱৰণী' : 'Reminder',
                  desc: 'Clear, gentle, conversational adult voice for daily care and medication routines.',
                  icon: Bell,
                  badgeColor: 'bg-sky-100 text-sky-900 border-sky-300'
                }
              ].map((role) => {
                const isSelected = settings.role === role.id;
                const IconComponent = role.icon;
                const isTesting = previewingRole === role.id;

                return (
                  <div
                    key={role.id}
                    onClick={() => handleRoleSelect(role.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#FAF6EE] border-[#C85A32] shadow-sm ring-1 ring-[#C85A32]/30'
                        : 'bg-white hover:bg-stone-50 border-stone-200'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSelected 
                          ? 'bg-[#C85A32] text-white border-[#A03E18]' 
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                      }`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-stone-900">
                            {role.title}
                          </h4>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${role.badgeColor}`}>
                            {role.indicTitle}
                          </span>
                        </div>
                        <p className="text-xs text-stone-600 mt-0.5 line-clamp-1">
                          {role.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleTestVoice(role.id, e)}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                        title={`Sample ${role.title} voice`}
                      >
                        <Play className={`w-3.5 h-3.5 fill-amber-800 ${isTesting ? 'animate-bounce' : ''}`} />
                        <span className="hidden sm:inline">Listen</span>
                      </button>

                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#C85A32] border-[#C85A32] text-white'
                          : 'border-stone-300 bg-white'
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Speed Slider (Older Adult Friendly) */}
          <div className="space-y-2.5 pt-2 border-t border-amber-900/10">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#C85A32]" />
                <span>{t('voice.speedLabel', 'Speaking Rate')}</span>
              </label>
              <span className="text-xs font-mono font-bold text-[#C85A32]">
                {settings.speed}x {settings.speed <= 0.85 ? '(Gentle / Relaxed)' : settings.speed === 0.9 ? '(Optimal)' : '(Standard)'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[
                { val: 0.75, label: '0.75x', desc: 'Slow' },
                { val: 0.88, label: '0.88x', desc: 'Gentle' },
                { val: 1.0, label: '1.0x', desc: 'Normal' },
                { val: 1.15, label: '1.15x', desc: 'Brisk' }
              ].map((rate) => (
                <button
                  key={rate.val}
                  type="button"
                  onClick={() => handleSpeedChange(rate.val)}
                  className={`p-2.5 rounded-xl text-center border transition-all ${
                    settings.speed === rate.val
                      ? 'bg-[#FAF6EE] border-[#C85A32] text-[#C85A32] font-black shadow-xs'
                      : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <p className="text-xs font-bold">{rate.label}</p>
                  <p className="text-[10px] text-stone-500">{rate.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Subtitles Toggle */}
          <div className="pt-2 border-t border-amber-900/10 flex items-center justify-between p-3.5 rounded-2xl bg-white border border-stone-200">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">
                  {t('voice.subtitlesToggle', 'Live Spoken Subtitles')}
                </p>
                <p className="text-xs text-stone-500">
                  {t('voice.subtitlesDesc', 'Show large readable text on screen whenever voice speaks')}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.subtitlesEnabled}
              onClick={handleToggleSubtitles}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.subtitlesEnabled ? 'bg-[#C85A32]' : 'bg-stone-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-flex h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out items-center justify-center text-[9px] font-black ${
                  settings.subtitlesEnabled ? 'translate-x-5 text-[#C85A32]' : 'translate-x-0 text-stone-500'
                }`}
              >
                {settings.subtitlesEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-stone-50 px-6 py-4 border-t border-stone-200 flex items-center justify-between">
          <span className="text-xs text-stone-500 italic">
            {t('voice.persistedNote', 'Settings saved automatically to this device')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-xs shadow-sm transition-transform active:scale-95"
          >
            {t('common.done', 'Done')}
          </button>
        </div>
      </div>
    </div>
  );
}
