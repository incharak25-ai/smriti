import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';
import {
  Volume2,
  Pill,
  CheckCircle2,
  Mic,
  MicOff,
  ChevronDown,
  ChevronUp,
  HelpCircle
} from 'lucide-react';

export default function CompanionGuide({ className = '' }) {
  const { t, i18n } = useTranslation();
  const { activePatient, toggleReminder } = useApp();

  const [isExpanded, setIsExpanded] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [gentleAnswer, setGentleAnswer] = useState('');
  const [isListeningSpeech, setIsListeningSpeech] = useState(false);
  const [reflectionAnswered, setReflectionAnswered] = useState(false);

  // Time-of-day detection
  const now = new Date();
  const currentHour = now.getHours();

  const timeOfDay = useMemo(() => {
    if (currentHour >= 5 && currentHour < 12) return 'morning';
    if (currentHour >= 12 && currentHour < 17) return 'afternoon';
    if (currentHour >= 17 && currentHour < 21) return 'evening';
    return 'night';
  }, [currentHour]);

  const patientName = activePatient?.name || 'Friend';
  const honorificName = patientName.includes('ji') || patientName.includes('Ji')
    ? patientName
    : `${patientName} ji`;

  // Check pending reminders for immediate gentle assistance
  const pendingReminders = useMemo(() => {
    if (!activePatient?.todayReminders) return [];
    return activePatient.todayReminders.filter(
      r => r.status !== 'completed' && !r.acknowledged
    );
  }, [activePatient?.todayReminders]);

  const nextReminder = pendingReminders[0];

  // Dynamic warm greeting and suggestion
  const companionMessage = useMemo(() => {
    const lang = i18n.language || 'en';

    if (lang === 'hi') {
      if (nextReminder) {
        return `नमस्ते ${honorificName}! आशा है आपकी सुबह बहुत सुंदर बीत रही है। डॉ. अनन्या ने आपकी "${nextReminder.title || 'दवाई'}" का समय रखा है। क्या हम एक घूंट पानी के साथ इसे ले लें?`;
      }
      if (timeOfDay === 'morning') {
        return `सुप्रभात ${honorificName}! खिड़की से धूप आ रही है और आपकी चाय मेज पर तैयार है। आज अपने मन को तरोताजा रखने के लिए एक हल्की पहेली या पारिवारिक कहानी सुनें?`;
      }
      if (timeOfDay === 'afternoon') {
        return `शुभ दोपहर ${honorificName}! दोपहर का शांत समय है। क्या आप 1974 की शादी की पुरानी तस्वीरें देखना चाहेंगे या थोड़ी देर विश्राम करेंगे?`;
      }
      if (timeOfDay === 'evening') {
        return `शुभ संध्या ${honorificName}! शाम की सुनहरी रोशनी बिखर रही है। चलिए साथ मिलकर बीहू के संगीत और धुनों को याद करते हैं।`;
      }
      return `शुभ रात्रि ${honorificName}। आज आपने बहुत अच्छा समय बिताया। मन को शांत रखें और आराम करें।`;
    }

    if (lang === 'as') {
      if (nextReminder) {
        return `নমস্কাৰ ${honorificName}! আপোনাৰ পুৱা শুভা হওক। আপোনাৰ "${nextReminder.title || 'ঔষধ'}" খোৱাৰ সময় হৈছে। পানীৰ সৈতে ঔষধখিনি লৈ লওঁ আহক।`;
      }
      if (timeOfDay === 'morning') {
        return `সুপ্ৰভাত ${honorificName}! গৰম চাহৰ কাপ আৰু ফুলৰ সুবাসেৰে পুৱাটো আৰম্ভ কৰক। আজি এখন পুৰণি ছবিৰ কাহিনী শুনো আহক?`;
      }
      return `নমস্কাৰ ${honorificName}! স্মৃতি আপোনাৰ লগত সদায় আছে। মন আনন্দিত ৰাখক।`;
    }

    // Default English
    if (nextReminder) {
      return `Good ${timeOfDay}, ${honorificName}! It is a peaceful day. Your caregiver has noted your "${nextReminder.title || 'Medicine'}" around this time. Shall we take a sip of water and mark it complete?`;
    }
    if (timeOfDay === 'morning') {
      return `Good morning, ${honorificName}! The morning sunlight is warm on your tea table. Take a gentle breath, enjoy the chai aroma, and whenever you are ready, let's explore a favorite family story.`;
    }
    if (timeOfDay === 'afternoon') {
      return `Good afternoon, ${honorificName}! A peaceful afternoon for quiet recollection. Would you like to look at the family photo album or listen to a familiar song?`;
    }
    if (timeOfDay === 'evening') {
      return `Good evening, ${honorificName}! The evening breeze is pleasant. Let's exercise our memory with a gentle rhythm match or a stroll through our memories.`;
    }
    return `Good night, ${honorificName}. You have completed all your daily steps with great care. Sleep peacefully and rest well.`;
  }, [honorificName, timeOfDay, nextReminder, i18n.language]);

  // Gentle Question of the Day (fosters cognitive warmth and interaction)
  const gentleQuestion = useMemo(() => {
    const lang = i18n.language || 'en';
    if (lang === 'hi') {
      return 'आज आपकी सुबह की चाय कैसी रही? क्या आपने अदरक या इलायची वाली चाय पसंद की?';
    }
    if (lang === 'as') {
      return 'আজি পুৱাৰ চাহ কাপ কেনে লাগিল? আপোনাৰ প্রিয় স্মৃতি কি?';
    }
    return 'How was your morning tea today? Did you enjoy the aroma of ginger or cardamom?';
  }, [i18n.language]);

  const handleSpeakMessage = () => {
    if (isSpeaking) {
      stopVoiceSpeech();
      setIsSpeaking(false);
      return;
    }

    const lang = i18n.language || 'en';
    setIsSpeaking(true);
    speakWithRole({
      text: companionMessage,
      langCode: lang,
      role: 'saathi',
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  };

  const handleAcknowledgeReminder = () => {
    if (!nextReminder) return;
    toggleReminder(nextReminder.id || nextReminder._id);
    const lang = i18n.language || 'en';
    const thankMsg = lang === 'hi'
      ? 'बहुत सुंदर! आपने अपनी दवाई समय पर ले ली। शाबाश!'
      : 'Wonderful! You took your medicine on time. Proud of you!';
    speakWithRole({ text: thankMsg, langCode: lang, role: 'reminder' });
  };

  const handleStartSpeechAnswer = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(t('stories.speechNotSupported', 'Speech recognition is not supported in this browser. Please use Chrome.'));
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
        setGentleAnswer(transcript);
      };
      recognition.onerror = () => setIsListeningSpeech(false);
      recognition.onend = () => {
        setIsListeningSpeech(false);
        setReflectionAnswered(true);
      };
      recognition.start();
    } catch (e) {
      setIsListeningSpeech(false);
    }
  };

  return (
    <div
      className={`rounded-3xl bg-gradient-to-br from-[#FFFDF9] to-[#FBF4E9] border-2 border-amber-900/15 shadow-xl transition-all duration-300 overflow-hidden ${className}`}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-4 bg-amber-100/60 border-b border-amber-900/10">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-11 h-11 rounded-2xl bg-amber-600 flex items-center justify-center text-white shadow-md text-xl">
              🌿
            </div>
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-stone-900 text-base md:text-lg font-serif">
                {t('companion.name', 'Smriti Saathi')}
              </h3>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded-full uppercase tracking-wider">
                {t('companion.badge', 'Caring Companion')}
              </span>
            </div>
            <p className="text-xs text-stone-600">
              {t('companion.sub', 'By your side throughout the day')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSpeakMessage}
            className={`p-2.5 rounded-xl transition-all flex items-center gap-1 text-xs font-bold shadow ${
              isSpeaking
                ? 'bg-amber-600 text-white animate-bounce'
                : 'bg-white hover:bg-amber-50 text-amber-950 border border-amber-300'
            }`}
            title="Read greeting and advice aloud"
          >
            {isSpeaking ? <Volume2 className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-700" />}
            <span className="hidden sm:inline">
              {isSpeaking ? t('companion.speaking', 'Reading...') : t('companion.readAloud', 'Read Aloud')}
            </span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-xl text-stone-500 hover:text-stone-800 hover:bg-white/80 transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Main Body */}
      {isExpanded && (
        <div className="p-5 space-y-4">
          {/* Main Greeting Bubble */}
          <div className="p-4 rounded-2xl bg-white border border-amber-900/10 shadow-sm text-stone-800 text-sm md:text-base leading-relaxed font-sans relative">
            <span className="text-amber-800 font-semibold block mb-1 text-xs uppercase tracking-wider">
              {t('companion.messageTitle', 'Morning Reflection & Guidance')}
            </span>
            <p className="font-medium text-stone-800">{companionMessage}</p>
          </div>

          {/* Quick Medication Action if due */}
          {nextReminder && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-900 text-sm">
                    {nextReminder.title}
                  </h4>
                  <p className="text-xs text-stone-600">
                    {nextReminder.time || 'Scheduled for today'} • {nextReminder.dosage || 'With water'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleAcknowledgeReminder}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t('companion.markTaken', 'Mark as Taken')}</span>
              </button>
            </div>
          )}

          {/* Gentle Conversation & Question of the Day */}
          <div className="p-4 rounded-2xl bg-amber-100/40 border border-amber-900/10 space-y-3">
            <div className="flex items-center gap-2 text-stone-800 font-bold text-xs uppercase tracking-wider">
              <HelpCircle className="w-4 h-4 text-amber-700" />
              <span>{t('companion.questionPrompt', 'Question of the Day')}</span>
            </div>

            <p className="text-sm md:text-base text-stone-800 font-medium italic">
              "{gentleQuestion}"
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={handleStartSpeechAnswer}
                disabled={isListeningSpeech}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow ${
                  isListeningSpeech
                    ? 'bg-rose-500 text-white animate-pulse'
                    : reflectionAnswered
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-900 hover:bg-stone-800 text-white'
                }`}
              >
                {isListeningSpeech ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" />
                    <span>{t('companion.listening', 'Listening to you...')}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t('companion.speakAnswer', 'Speak Your Response')}</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setGentleAnswer('The tea was delicious and warm.');
                  setReflectionAnswered(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-stone-200 text-xs font-medium"
              >
                ☕ {t('companion.ans1', 'It was delicious')}
              </button>
              <button
                onClick={() => {
                  setGentleAnswer('Enjoying the peaceful morning.');
                  setReflectionAnswered(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-stone-800 border border-stone-200 text-xs font-medium"
              >
                ☀️ {t('companion.ans2', 'Enjoying the morning')}
              </button>
            </div>

            {gentleAnswer && (
              <div className="mt-2 p-3 rounded-xl bg-white border border-amber-300 text-xs md:text-sm text-stone-900 font-medium italic">
                "{gentleAnswer}"
                <span className="block mt-1 text-[11px] text-emerald-700 font-semibold not-italic">
                  ✓ {t('companion.recordedLoving', 'Thank you for sharing your thoughts!')}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
