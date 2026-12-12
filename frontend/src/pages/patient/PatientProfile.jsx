import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { calculatePatientStreak } from '../../utils/streakUtils';
import PatientNavShell from '../../components/patient/PatientNavShell';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';
import { 
  ArrowLeft, 
  User, 
  Phone, 
  MapPin, 
  Languages, 
  Flame, 
  HeartHandshake, 
  CheckCircle2, 
  ShieldCheck, 
  Volume2, 
  VolumeX,
  LogOut,
  Sparkles,
  Calendar,
  Pill,
  Clock,
  Download,
  Smartphone
} from 'lucide-react';

export default function PatientProfile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { 
    activePatient, 
    logoutPatient, 
    currentLanguage, 
    updatePatient, 
    loadGameSessions,
    voiceAutoPlay,
    toggleVoiceAutoPlay
  } = useApp();
  const [patientSessions, setPatientSessions] = useState([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioMessage, setAudioMessage] = useState('');

  const isHindi = (currentLanguage?.code || '').startsWith('hi');

  const completedCount = activePatient?.todayReminders?.filter(r => r.status === 'completed' || r.acknowledged === true).length || 0;
  const totalCount = activePatient?.todayReminders?.length || 10;
  const isDemo = activePatient?.isDemoSeed === true || 
    ['pat-1', 'pat-2', 'pat-3'].includes(activePatient?.id) || 
    ['Ramesh Sharma', 'Meera Baruah', 'Biren Das'].includes(activePatient?.name);

  const streakDays = isDemo 
    ? (activePatient?.streakDays || 14) 
    : calculatePatientStreak(activePatient, patientSessions, activePatient?.todayReminders || []);

  useEffect(() => {
    return () => {
      stopVoiceSpeech();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const pId = activePatient?.id || activePatient?._id;
    if (pId && typeof loadGameSessions === 'function') {
      loadGameSessions(pId).then(sessions => {
        if (isMounted && Array.isArray(sessions)) {
          setPatientSessions(sessions);
        }
      }).catch(err => {
        console.warn('Could not load game sessions for patient profile:', err);
      });
    }
    return () => { isMounted = false; };
  }, [activePatient?.id, activePatient?._id, loadGameSessions]);

  // Voice narration helper
  const speakText = (text) => {
    setAudioMessage(text);
    speakWithRole({
      text,
      langCode: currentLanguage?.code || 'en',
      role: 'saathi',
      onStart: () => setIsPlayingAudio(true),
      onEnd: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false)
    });
  };

  const handleReadProfileAudio = () => {
    const isHindiLang = (currentLanguage?.code || '').startsWith('hi');
    const isAssamese = (currentLanguage?.code || '').startsWith('as');

    let speech = '';
    if (isHindiLang) {
      speech = `नमस्ते ${activePatient?.name || 'जी'}। आप प्राथमिक देखभालकर्ता ${activePatient?.primaryCaregiver || 'डॉ. अनन्या शर्मा'} के तहत पंजीकृत हैं। आपका आपातकालीन संपर्क ${activePatient?.emergencyContact || 'सेट'} है। आपने लगातार ${streakDays} दिनों का स्मृति क्रम पूरा किया है।`;
    } else if (isAssamese) {
      speech = `নমস্কাৰ ${activePatient?.name || 'ডাঙৰীয়া'}। আপুনি প্ৰধান তত্ত্বাৱধায়ক ${activePatient?.primaryCaregiver || 'ডাঃ অনন্যা শৰ্মা'}-ৰ তত্ত্বাৱধানত আছে।`;
    } else {
      speech = `Hello ${activePatient?.name || 'Elder'}. You are registered under primary caregiver ${activePatient?.primaryCaregiver || 'Dr. Ananya Sharma'}. Your emergency contact is ${activePatient?.emergencyContact || 'configured'}. You have completed your memory streak of ${streakDays} ${streakDays === 1 ? 'day' : 'days'}.`;
    }
    speakText(speech);
  };

  return (
    <PatientNavShell pageTitle="My Profile & Care Details">
      <div className="space-y-6">
        
        {/* TOP NAVIGATION */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/patient')}
            className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white hover:bg-stone-50 border border-[#E5E0D8] text-[#2B2B2B] font-bold text-sm sm:text-base shadow-2xs transition-all cursor-pointer min-h-[48px]"
          >
            <ArrowLeft className="w-5 h-5 text-[#B5502E]" />
            <span>{t('profilePage.backToDashboard')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              logoutPatient();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white hover:bg-stone-50 text-[#6B6B6B] hover:text-[#C0392B] font-bold text-xs sm:text-sm border border-[#E5E0D8] transition-colors cursor-pointer min-h-[48px]"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('profilePage.logout', isHindi ? 'लॉग आउट' : 'Log Out')}</span>
          </button>
        </div>

        {/* PROFILE HEADER */}
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#E5E0D8] shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6">
            
            {/* Avatar & Patient Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5">
              <div className="relative shrink-0">
                {activePatient?.avatar ? (
                  <img
                    src={activePatient.avatar}
                    alt={activePatient?.name || 'Patient'}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-[#E5E0D8] shadow-xs"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-amber-800 text-white font-bold text-3xl flex items-center justify-center border-2 border-[#E5E0D8] shadow-xs">
                    {activePatient?.name?.charAt(0)?.toUpperCase() || 'P'}
                  </div>
                )}
                <span className="absolute -bottom-1 -right-1 bg-[#B5502E] text-white p-1.5 rounded-full shadow-xs border-2 border-white">
                  <User className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDF6F0] text-[#B5502E] border border-[#B5502E]/20 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('profilePage.earlySupport', 'Early Memory Support')}</span>
                </span>

                <h1 className="text-2xl sm:text-3xl font-black text-[#2B2B2B]">
                  {activePatient?.name || 'Ramesh Sharma'}
                </h1>

                <p className="text-xs sm:text-sm text-[#6B6B6B] font-semibold flex items-center justify-center sm:justify-start gap-2">
                  <span>Age {activePatient?.age || 74}</span>
                  <span>•</span>
                  <span>{activePatient?.location || 'Guwahati, Assam'}</span>
                </p>
              </div>
            </div>

            {/* Read Aloud Button (Min 56px) */}
            <div className="w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={handleReadProfileAudio}
                className={`w-full sm:w-auto min-h-[56px] px-6 py-3.5 rounded-2xl flex items-center justify-center gap-2.5 text-sm sm:text-base font-bold shadow-xs transition-all cursor-pointer ${
                  isPlayingAudio
                    ? 'bg-[#2C5AA0] text-white ring-4 ring-[#2C5AA0]/30 animate-pulse'
                    : 'bg-[#2C5AA0] hover:bg-[#224780] text-white'
                }`}
              >
                <Volume2 className="w-5 h-5 shrink-0" />
                <span>{isPlayingAudio ? t('profilePage.speaking') : t('profilePage.listenProfile', 'Listen')}</span>
              </button>
            </div>

          </div>
        </div>

        {/* ESSENTIAL STAT CARDS (ICON + LABEL + VALUE - NO NOISY SUBTEXT) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* 1. Primary Caregiver */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF4FA] border border-[#2C5AA0]/20 flex items-center justify-center text-[#2C5AA0] shrink-0">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.caregiverDoctor', 'Caregiver')}
              </p>
              <p className="text-base sm:text-lg font-black text-[#2B2B2B]">
                {activePatient?.primaryCaregiver || 'Dr. Ananya Sharma'}
              </p>
            </div>
          </div>

          {/* 2. Emergency Contact */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FDF6F0] border border-[#B5502E]/20 flex items-center justify-center text-[#B5502E] shrink-0">
              <Phone className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.emergencyPhone', 'Emergency Contact')}
              </p>
              <p className="text-base sm:text-lg font-black text-[#2B2B2B]">
                {activePatient?.emergencyContact || '+91 98765 43210'}
              </p>
            </div>
          </div>

          {/* 3. Preferred Language */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF4FA] border border-[#2C5AA0]/20 flex items-center justify-center text-[#2C5AA0] shrink-0">
              <Languages className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.languageCard', 'Language')}
              </p>
              <p className="text-base sm:text-lg font-black text-[#2B2B2B]">
                {currentLanguage?.name || 'English'}
              </p>
            </div>
          </div>

          {/* 4. Memory Routine Streak */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FDF6F0] border border-[#B5502E]/20 flex items-center justify-center text-[#B5502E] shrink-0">
              <Flame className="w-7 h-7 fill-[#B5502E]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.streakCard', 'Memory Streak')}
              </p>
              <p className="text-base sm:text-lg font-black text-[#2B2B2B]">
                {(currentLanguage?.code || '').startsWith('hi') ? `${streakDays} दिन लगातार` : `${streakDays} ${streakDays === 1 ? 'Day' : 'Days'} in a row`}
              </p>
            </div>
          </div>

          {/* 5. Today's Adherence */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EDF7F2] border border-[#A3D9C1] flex items-center justify-center text-[#1F6B4A] shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.adherenceCard', "Today's Routines")}
              </p>
              <p className="text-base sm:text-lg font-black text-[#1F6B4A]">
                {completedCount} of {totalCount} Done
              </p>
            </div>
          </div>

          {/* 6. Biometric Security */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E0D8] shadow-2xs flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#EFF4FA] border border-[#2C5AA0]/20 flex items-center justify-center text-[#2C5AA0] shrink-0">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#6B6B6B] uppercase tracking-wider">
                {t('profilePage.securityCard', 'Security')}
              </p>
              <p className="text-base sm:text-lg font-black text-[#2B2B2B]">
                4-Digit PIN & Fingerprint
              </p>
            </div>
          </div>

        </div>

        {/* ======================================================== */}
        {/* VOICE AUTO-PLAY ACCESSIBILITY TOGGLE                     */}
        {/* ======================================================== */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-[#E5E0D8] shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            <div className="flex items-start sm:items-center gap-4">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                voiceAutoPlay 
                  ? 'bg-[#EDF7F2] border-[#A3D9C1] text-[#1F6B4A]' 
                  : 'bg-stone-100 border-stone-200 text-[#6B6B6B]'
              }`}>
                {voiceAutoPlay ? <Volume2 className="w-7 h-7" /> : <VolumeX className="w-7 h-7" />}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xl sm:text-2xl font-black text-[#2B2B2B]">
                    {isHindi ? "आवाज का स्वतः प्ले" : "Auto-Play Voice Greetings"}
                  </h3>
                  <span className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${
                    voiceAutoPlay
                      ? 'bg-[#EDF7F2] text-[#1F6B4A] border-[#A3D9C1]'
                      : 'bg-stone-100 text-[#6B6B6B] border-stone-200'
                  }`}>
                    {voiceAutoPlay ? (isHindi ? "सक्रिय" : "ON") : (isHindi ? "बंद" : "OFF")}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#6B6B6B] font-medium">
                  {isHindi 
                    ? "पेज खोलने पर स्मृति स्वतः आवाज में बोलेगी। 'सुनें' बटन हमेशा काम करेंगे।" 
                    : "Smriti will speak greetings automatically on page open. Manual Listen buttons always work."}
                </p>
              </div>
            </div>

            {/* Accessible Toggle Button */}
            <div className="flex items-center gap-3 self-end sm:self-center">
              <button
                type="button"
                role="switch"
                aria-checked={voiceAutoPlay}
                onClick={toggleVoiceAutoPlay}
                className={`relative inline-flex h-10 w-20 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none shadow-xs ${
                  voiceAutoPlay ? 'bg-[#1F6B4A]' : 'bg-stone-300'
                }`}
                aria-label="Toggle auto-play voice greetings"
              >
                <span
                  className={`pointer-events-none inline-flex h-9 w-9 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out items-center justify-center text-[10px] font-black ${
                    voiceAutoPlay ? 'translate-x-10 text-[#1F6B4A]' : 'translate-x-0 text-[#6B6B6B]'
                  }`}
                >
                  {voiceAutoPlay ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

          </div>
        </div>

        {/* ======================================================== */}
        {/* PERSONALISED LIVING WORLD PREFERENCES                    */}
        {/* ======================================================== */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E0D8] shadow-2xs space-y-5">
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-[#E5E0D8] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-800 flex items-center justify-center font-bold">
                <Sparkles className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-black text-[#2B2B2B]">
                  {isHindi ? "लिविंग वर्ल्ड व्यक्तिगत सेटिंग्स" : "Living World Personalization"}
                </h3>
                <p className="text-xs sm:text-sm text-[#6B6B6B] font-medium">
                  {isHindi
                    ? "अपने पसंदीदा वातावरण और सांस्कृतिक रुचियों को अनुकूलित करें।"
                    : "Customize your preferred cultural environments and daily engagement."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset your personalized journey settings back to default?')) {
                  localStorage.removeItem('smriti_today_journey');
                  localStorage.removeItem('smriti_user_preferences');
                  localStorage.removeItem('smriti_journey_history');
                  window.location.reload();
                }
              }}
              className="text-xs font-bold text-stone-500 hover:text-rose-600 underline cursor-pointer"
            >
              Reset Personalization
            </button>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-stone-500">
              6 Cultural Living Worlds
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { id: 'home', label: '🏡 Familiar Home' },
                { id: 'assamese_village', label: '🌾 Assamese Village' },
                { id: 'local_market', label: '🧺 Local Market' },
                { id: 'riverside', label: '🌊 Brahmaputra River' },
                { id: 'celebration', label: '✨ Celebration' },
                { id: 'garden', label: '🌸 Nature Garden' }
              ].map(w => (
                <div key={w.id} className="p-3 rounded-2xl bg-stone-50 border border-stone-200 text-xs sm:text-sm font-bold text-stone-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{w.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone-500 italic pt-1">
              Smriti adapts today's suggested journey to the time of day and your completed memories, always providing an effortless return to your home.
            </p>
          </div>
        </div>

        {/* ======================================================== */}
        {/* PWA INSTALL CARD: ADD TO HOME SCREEN                     */}
        {/* ======================================================== */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E0D8] shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF7ED] border border-[#9a3412]/30 text-[#9a3412] flex items-center justify-center shrink-0">
                <Smartphone className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-black text-[#2B2B2B]">
                  {isHindi ? "फोन पर ऐप इंस्टॉल करें" : "Install App on Your Device"}
                </h3>
                <p className="text-xs sm:text-sm text-[#6B6B6B] font-medium">
                  {isHindi 
                    ? "तेज़ 1-टैप उपयोग और ऑफ़लाइन कार्य करने के लिए स्मृति को होम स्क्रीन पर जोड़ें।" 
                    : "Add Smriti to your home screen for fast 1-tap access and offline tools."}
                </p>
              </div>
            </div>

            <div className="self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('smriti_trigger_pwa_install'));
                }}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#9a3412] to-[#c2410c] hover:from-[#7c2d12] hover:to-[#9a3412] text-white font-black text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-98"
              >
                <Download className="w-4 h-4" />
                <span>{isHindi ? "ऐप इंस्टॉल करें" : "Install App"}</span>
              </button>
            </div>

          </div>
        </div>

        {/* PRIVACY & DPDP ACT COMPLIANCE CARD */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E0D8] shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl sm:text-2xl font-black text-[#2B2B2B]">
                    {isHindi ? "गोपनीयता और डेटा सुरक्षा" : "Privacy & Data Protection"}
                  </h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-100 text-teal-800 border border-teal-200">
                    DPDP 2023
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#6B6B6B] font-medium">
                  {isHindi 
                    ? "आपका स्वास्थ्य डेटा, दवा का समय और पारिवारिक तस्वीरें केवल आपके और आपके डॉक्टर के लिए सुरक्षित हैं।" 
                    : "Your health records, routines, and family portraits are encrypted and strictly protected under Indian Law."}
                </p>
              </div>
            </div>

            <div className="self-end sm:self-center">
              <Link
                to="/privacy-policy"
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-teal-900 border border-stone-300 font-black text-sm flex items-center justify-center gap-2 shadow-2xs cursor-pointer transition-all active:scale-98"
              >
                <span>{isHindi ? "गोपनीयता नीति पढ़ें" : "View Privacy Policy"}</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </PatientNavShell>
  );
}