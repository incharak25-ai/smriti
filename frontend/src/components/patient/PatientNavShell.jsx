import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { 
  Home, 
  Film,
  CalendarDays,
  Puzzle,
  Users,
  BookOpen, 
  Bell, 
  BrainCircuit, 
  Heart, 
  User, 
  Globe, 
  LogOut, 
  ChevronDown, 
  Type, 
  ArrowLeft, 
  CheckCircle2, 
  Volume2, 
  SlidersHorizontal, 
  X, 
  Check, 
  Download, 
  Trees, 
  Sparkles,
  Settings
} from 'lucide-react';
import { getStoredPatientSession } from '../../utils/authUtils';
import MemoryOfHomeModal from './MemoryOfHomeModal';
import VoiceSettingsModal from './VoiceSettingsModal';
import SpeechSubtitlesBar from './SpeechSubtitlesBar';
import { NORTHEAST_STATES, getRegionById } from '../../data/regionalData';
import { initialPatients } from '../../data/mockData';
import SmritiLogo from '../common/SmritiLogo';

export default function PatientNavShell({ children, showBack = false, pageTitle = '' }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { 
    currentLanguage, 
    setCurrentLanguage, 
    regionalLanguages, 
    activePatient, 
    patients,
    logoutPatient,
    voiceAutoPlay,
    toggleVoiceAutoPlay,
    isCaregiverLoggedIn,
    setDirectPatientSession
  } = useApp();

  const isCaregiverAuth = Boolean(isCaregiverLoggedIn || localStorage.getItem('smriti_caregiver_token'));

  useEffect(() => {
    const session = getStoredPatientSession();
    if (!session.isValid && !isCaregiverAuth) {
      navigate('/patient/login', { replace: true });
    }
  }, [navigate, isCaregiverAuth]);

  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [comingSoonToast, setComingSoonToast] = useState('');
  const [memoryModalOpen, setMemoryModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  // Regional State Personalization (Assam, Meghalaya, etc.)
  const [selectedStateId, setSelectedStateId] = useState(() => {
    return localStorage.getItem('smriti_patient_state') || 'assam';
  });

  const currentRegion = getRegionById(selectedStateId);

  useEffect(() => {
    if (activePatient?.location || activePatient?.nativeLanguage) {
      const loc = (activePatient.location || '').toLowerCase();
      const lang = (activePatient.nativeLanguage || '').toLowerCase();
      let targetState = 'assam';
      if (loc.includes('meghalaya') || loc.includes('shillong') || lang.includes('khasi') || lang.includes('garo')) {
        targetState = 'meghalaya';
      } else if (loc.includes('assam') || loc.includes('guwahati') || lang.includes('assamese') || lang.includes('bodo')) {
        targetState = 'assam';
      } else if (loc.includes('manipur') || loc.includes('imphal') || lang.includes('manipuri') || lang.includes('meitei')) {
        targetState = 'manipur';
      } else if (loc.includes('mizoram') || loc.includes('aizawl') || lang.includes('mizo')) {
        targetState = 'mizoram';
      } else if (loc.includes('nagaland') || loc.includes('kohima') || lang.includes('nagamese') || lang.includes('ao')) {
        targetState = 'nagaland';
      } else if (loc.includes('tripura') || loc.includes('agartala') || lang.includes('kokborok')) {
        targetState = 'tripura';
      } else if (loc.includes('arunachal') || loc.includes('itanagar')) {
        targetState = 'arunachal';
      } else if (loc.includes('sikkim') || loc.includes('gangtok') || lang.includes('nepali')) {
        targetState = 'sikkim';
      }
      setSelectedStateId(targetState);
      localStorage.setItem('smriti_patient_state', targetState);
    }
  }, [activePatient]);

  useEffect(() => {
    const handleStateChange = () => {
      const stored = localStorage.getItem('smriti_patient_state');
      if (stored && stored !== selectedStateId) {
        setSelectedStateId(stored);
      }
    };
    const handleOpenMemoryModal = () => setMemoryModalOpen(true);
    const handleOpenVoiceModal = () => setVoiceModalOpen(true);

    window.addEventListener('smriti_state_changed', handleStateChange);
    window.addEventListener('smriti_open_memory_modal', handleOpenMemoryModal);
    window.addEventListener('smriti_open_voice_modal', handleOpenVoiceModal);
    return () => {
      window.removeEventListener('smriti_state_changed', handleStateChange);
      window.removeEventListener('smriti_open_memory_modal', handleOpenMemoryModal);
      window.removeEventListener('smriti_open_voice_modal', handleOpenVoiceModal);
    };
  }, [selectedStateId]);

  const handleSelectState = (stateId) => {
    setSelectedStateId(stateId);
    localStorage.setItem('smriti_patient_state', stateId);
    window.dispatchEvent(new Event('smriti_state_changed'));
  };

  // A+ / A- Text Size Accessibility (Older Adult Friendly)
  const [fontSizeLevel, setFontSizeLevel] = useState(() => {
    return localStorage.getItem('smriti_text_size') || 'normal';
  });

  useEffect(() => {
    localStorage.setItem('smriti_text_size', fontSizeLevel);
    const root = document.documentElement;
    if (fontSizeLevel === 'xl') {
      root.style.fontSize = '18.5px';
    } else if (fontSizeLevel === 'large') {
      root.style.fontSize = '17.2px';
    } else {
      root.style.fontSize = '16px';
    }
  }, [fontSizeLevel]);

  const toggleFontSize = () => {
    setFontSizeLevel(prev => {
      if (prev === 'normal') return 'large';
      if (prev === 'large') return 'xl';
      return 'normal';
    });
  };

  const handleLanguageSelect = (lang) => {
    setCurrentLanguage(lang);
    setLangDropdownOpen(false);
    if (lang.status === 'coming_soon') {
      setComingSoonToast(`${lang.name} ${t('navbar.comingSoonNotice', 'is coming soon in future updates.')}`);
      setTimeout(() => setComingSoonToast(''), 3500);
    }
  };

  // Overdue reminders count for real-time notification badge
  const overdueCount = React.useMemo(() => {
    if (!activePatient?.todayReminders) return 0;
    const now = new Date();
    return activePatient.todayReminders.filter(rem => {
      const isDone = rem.status === 'completed' || rem.acknowledged === true;
      if (isDone) return false;
      
      let hours = 9;
      let minutes = 0;
      if (rem.scheduledTime) {
        const d = new Date(rem.scheduledTime);
        if (!isNaN(d.getTime())) {
          hours = d.getHours();
          minutes = d.getMinutes();
        }
      } else if (rem.time) {
        const match = rem.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (match) {
          hours = parseInt(match[1], 10);
          minutes = parseInt(match[2], 10);
          const period = match[3]?.toUpperCase();
          if (period === 'PM' && hours < 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;
        }
      }
      const sched = new Date(now);
      sched.setHours(hours, minutes, 0, 0);
      const diffMins = (now.getTime() - sched.getTime()) / (1000 * 60);
      return diffMins > 60;
    }).length;
  }, [activePatient?.todayReminders]);

  // Primary destinations matching reference design
  const navItems = [
    { label: t('nav.home', 'Home'), path: '/patient', icon: Home, exact: true },
    { label: t('nav.stories', 'My Stories'), path: '/patient/stories', icon: Film },
    { label: t('nav.reminders', 'Daily Care'), path: '/patient/reminders', icon: CalendarDays },
    { label: t('nav.games', 'Games'), path: '/patient/games', icon: Puzzle },
    { label: t('nav.family', 'Family'), path: '/patient/family', icon: Users },
    { label: t('nav.profile', 'Profile'), path: '/patient/profile', icon: User }
  ];

  const isNavActive = (item) => {
    if (item.exact) return location.pathname === item.path;
    if (item.path === '/patient/stories' && location.pathname.startsWith('/patient/memory-bank')) {
      return true;
    }
    return location.pathname.startsWith(item.path);
  };

  const isHindi = (currentLanguage?.code || '').startsWith('hi');

  const isHomePage = location.pathname === '/patient';

  return (
    <div className={`text-[#FAF6EE] flex flex-col relative selection:bg-amber-400 selection:text-stone-950 font-sans ${
      isHomePage 
        ? 'w-screen h-screen h-[100dvh] w-[100vw] overflow-hidden fixed inset-0 bg-transparent' 
        : 'min-h-screen bg-stone-950'
    }`}>
      
      {/* Top Notification Toast */}
      {comingSoonToast && (
        <div className="fixed top-0 inset-x-0 z-50 bg-[#C85A32] text-white text-xs font-bold text-center py-2 px-4 shadow-md animate-in fade-in">
          {comingSoonToast}
        </div>
      )}

      {/* Clinician / Caregiver Preview Mode Banner */}
      {isCaregiverAuth && (
        <div className="bg-stone-900/90 backdrop-blur-md text-white px-4 sm:px-6 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/10 text-xs shadow-md z-40 relative">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30 text-[10px] uppercase tracking-wider shrink-0">
              Caregiver Simulation
            </span>
            <span className="text-stone-300 truncate text-[11px] sm:text-xs">
              Viewing as <strong className="text-white">{activePatient?.name || 'Patient'}</strong>
            </span>
            {patients && patients.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const list = (patients && patients.length > 0) ? patients : initialPatients;
                  const currentIndex = list.findIndex(p => (p._id || p.id) === (activePatient?._id || activePatient?.id) || p.name === activePatient?.name);
                  const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % list.length : 0;
                  const targetPatient = list[nextIndex];
                  if (setDirectPatientSession && targetPatient) {
                    setDirectPatientSession(targetPatient);
                  }
                }}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-emerald-300 hover:text-white transition-colors cursor-pointer text-[10px] font-bold border border-white/20"
                title="Switch preview to next patient"
              >
                ⇄ Switch Patient
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('/caregiver')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs shrink-0 self-end sm:self-auto"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Caregiver Portal</span>
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. FLOATING TRANSLUCENT TOP HEADER (Matching Reference)  */}
      {/* ======================================================== */}
      <header className="fixed top-0 inset-x-0 z-30 bg-stone-950/30 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3.5 transition-all pointer-events-auto">
        <div className="w-full flex items-center justify-between gap-4">
          
          {/* Left: Brand Identity (Lotus + स्मृति • Smriti + Edition) */}
          <div className="flex items-center gap-3 min-w-0">
            {showBack && (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EE] border border-white/20 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0 backdrop-blur-md"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <Link to="/patient" className="flex items-center gap-3 group focus:outline-none">
              <SmritiLogo 
                variant="horizontal" 
                theme="light" 
                size="md" 
                edition={`${currentRegion.name} Edition`} 
              />
            </Link>
          </div>

          {/* Right Action Pills (Matching Reference Image) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            
            {/* 1. Voice & Sound Capsule */}
            <button
              type="button"
              onClick={() => setVoiceModalOpen(true)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EE] border border-white/20 font-medium text-xs sm:text-sm flex items-center gap-2 shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer"
              title="Voice & Sound Settings"
            >
              <svg className="w-4 h-4 text-stone-200 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M2 12h1" />
                <path d="M5 9v6" />
                <path d="M8 6v12" />
                <path d="M11 4v16" />
                <path d="M14 7v10" />
                <path d="M17 10v4" />
                <path d="M20 12h1" />
              </svg>
              <span className="font-sans font-medium">Voice & Sound</span>
            </button>

            {/* 2. Text Size Accessibility Capsule (A-  A  A+) */}
            <button
              type="button"
              onClick={toggleFontSize}
              className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EE] border border-white/20 font-mono text-xs sm:text-sm flex items-center gap-2 shadow-sm backdrop-blur-md transition-all active:scale-95"
              title="Adjust text size for easier reading"
            >
              <span className={fontSizeLevel === 'normal' ? 'text-amber-300 font-bold' : 'text-stone-400'}>A-</span>
              <span className={fontSizeLevel === 'large' ? 'text-amber-300 font-bold' : 'text-stone-200'}>A</span>
              <span className={fontSizeLevel === 'xl' ? 'text-amber-300 font-bold' : 'text-stone-400'}>A+</span>
            </button>

            {/* 3. Language Selector Capsule (Globe + English v) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EE] border border-white/20 font-medium text-xs sm:text-sm flex items-center gap-1.5 shadow-sm backdrop-blur-md transition-all"
                aria-expanded={langDropdownOpen}
              >
                <Globe className="w-4 h-4 text-stone-300" />
                <span>{currentLanguage.name.split(' ')[0]}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-stone-300 transition-transform ${langDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {langDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-72 rounded-3xl bg-stone-900/95 backdrop-blur-2xl border border-white/15 shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 max-h-[420px] overflow-y-auto text-[#FAF6EE]"
                  onMouseLeave={() => setLangDropdownOpen(false)}
                >
                  <div className="px-4 py-2 text-[10px] font-black text-amber-300 bg-white/5 uppercase tracking-wider flex items-center justify-between border-b border-white/10">
                    <span>Active Voice & Narration</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">Live</span>
                  </div>
                  {regionalLanguages.filter(l => l.status === 'active').map((lang) => {
                    const isCurrent = currentLanguage.code === lang.code;
                    return (
                      <button
                        key={lang.code}
                        onClick={() => handleLanguageSelect(lang)}
                        className={`w-full text-left px-4 py-2.5 text-xs flex items-center justify-between transition-colors border-b border-white/5 ${
                          isCurrent
                            ? 'bg-amber-500/20 text-amber-300 font-black'
                            : 'text-stone-300 hover:bg-white/10 font-medium'
                        }`}
                      >
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span>{lang.name}</span>
                            {isCurrent && <Check className="w-3.5 h-3.5 text-amber-300 stroke-[3]" />}
                          </div>
                          {lang.region && (
                            <span className="text-[10px] text-stone-400">{lang.region}</span>
                          )}
                        </div>
                        <span className="text-xs text-stone-400 italic">
                          {lang.greeting.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}

                  <div className="px-4 py-2 mt-2 text-[10px] font-black text-amber-300 bg-white/5 uppercase tracking-wider flex items-center justify-between border-y border-white/10">
                    <span>Coming Soon (NER Regional)</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-400/30">Soon</span>
                  </div>
                  {regionalLanguages.filter(l => l.status === 'coming_soon').map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => handleLanguageSelect(lang)}
                      className="w-full text-left px-4 py-2 text-xs flex items-center justify-between text-stone-400 hover:bg-white/5 border-b border-white/5"
                    >
                      <span>{lang.name}</span>
                      <span className="text-[10px] text-stone-500 italic">{lang.greeting.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Profile Circular Button */}
            <Link
              to="/patient/profile"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF6EE] border border-white/20 flex items-center justify-center shadow-sm backdrop-blur-md transition-all active:scale-95 cursor-pointer"
              title="Patient Profile"
            >
              <User className="w-5 h-5 text-stone-200" />
            </Link>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. MAIN UNRESTRICTED FULL-PAGE CONTENT CANVAS            */}
      {/* ======================================================== */}
      <main className={`flex-1 w-full relative z-10 ${isHomePage ? 'h-full overflow-hidden' : 'max-w-7xl mx-auto pt-24 pb-32 px-4 sm:px-8'}`}>
        {children}
      </main>

      {/* ======================================================== */}
      {/* 3. FLOATING LIVE SPOKEN SUBTITLES BAR                     */}
      {/* ======================================================== */}
      <SpeechSubtitlesBar />

      {/* ======================================================== */}
      {/* 4. FLOATING HERITAGE DOCK (Matching Reference Image)     */}
      {/* ======================================================== */}
      <nav 
        aria-label="Primary Navigation Dock"
        className="fixed bottom-5 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none flex justify-center"
      >
        <div className="pointer-events-auto bg-stone-950/55 backdrop-blur-2xl border border-white/20 shadow-2xl rounded-[32px] p-2 max-w-xl w-full flex items-center justify-between gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active = isNavActive(item);
            const Icon = item.icon;
            const isReminders = item.path === '/patient/reminders';

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex-1 min-h-[54px] py-1.5 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative group ${
                  active
                    ? 'bg-gradient-to-b from-[#ca7a3e] to-[#a85822] text-white shadow-lg shadow-amber-950/50 ring-1 ring-amber-300/40 font-bold scale-[1.02]'
                    : 'text-stone-300 hover:text-white hover:bg-white/10 active:scale-95 font-medium'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${
                    active ? 'text-white stroke-[2.4]' : 'text-stone-300 stroke-[1.8]'
                  }`} />
                  
                  {isReminders && overdueCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E53E3E] text-white text-[10px] font-black flex items-center justify-center animate-pulse shadow-sm">
                      {overdueCount}
                    </span>
                  )}
                </div>

                <span className={`text-[10px] sm:text-xs tracking-tight truncate max-w-full text-center ${
                  active ? 'text-white font-bold' : 'text-stone-300'
                }`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ======================================================== */}
      {/* 5. MOBILE SETTINGS & PREFERENCES SLIDE-UP MODAL          */}
      {/* ======================================================== */}
      {mobileSettingsOpen && (
        <div 
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setMobileSettingsOpen(false)}
        >
          <div 
            className="w-full max-w-md bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl max-h-[85vh] overflow-y-auto border border-amber-900/20 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-amber-900/10">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#C85A32]" />
                <h3 className="text-lg font-serif font-black text-stone-900">
                  {isHindi ? "स्मृति सेटिंग्स" : "Smriti Sanctuary Settings"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobileSettingsOpen(false)}
                className="w-9 h-9 rounded-xl bg-stone-100 text-stone-600 hover:text-stone-900 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Voice Architecture Trigger */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-[#C85A32]" />
                <div>
                  <p className="text-xs font-black text-stone-900">Voice Narrator & Saathi</p>
                  <p className="text-[10px] text-stone-600">3 Voice Roles, Speed & Subtitles</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileSettingsOpen(false);
                  setVoiceModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#C85A32] text-white text-xs font-bold shadow-xs"
              >
                Configure
              </button>
            </div>

            {/* Text Size Accessibility */}
            <div className="space-y-2">
              <label className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Type className="w-4 h-4 text-[#C85A32]" />
                <span>{isHindi ? "अक्षर का आकार (Text Size)" : "Reading Text Size"}</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { level: 'normal', label: 'Normal (A)', preview: 'text-sm' },
                  { level: 'large', label: 'Large (A+)', preview: 'text-base' },
                  { level: 'xl', label: 'Max (A++)', preview: 'text-lg' }
                ].map((item) => (
                  <button
                    key={item.level}
                    type="button"
                    onClick={() => setFontSizeLevel(item.level)}
                    className={`min-h-[46px] p-2 rounded-xl font-bold flex flex-col items-center justify-center border transition-all ${
                      fontSizeLevel === item.level
                        ? 'bg-[#FAF6EE] text-[#C85A32] border-2 border-[#C85A32] font-black'
                        : 'bg-white text-stone-700 border-stone-200'
                    }`}
                  >
                    <span className={item.preview}>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Northeast State Hometown */}
            <div className="space-y-2 pt-2 border-t border-amber-900/10">
              <label className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                <Trees className="w-4 h-4 text-emerald-800" />
                <span>Hometown / Northeast Region</span>
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                {NORTHEAST_STATES.map((st) => {
                  const isSelected = selectedStateId.toLowerCase() === st.id.toLowerCase();
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSelectState(st.id)}
                      className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between border ${
                        isSelected
                          ? 'bg-emerald-50 text-emerald-950 border-emerald-600 font-black'
                          : 'bg-white text-stone-700 border-stone-200'
                      }`}
                    >
                      <span className="truncate">{st.emblemEmoji} {st.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-800 stroke-[3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Install PWA App */}
            <div className="pt-2 border-t border-amber-900/10">
              <button
                type="button"
                onClick={() => {
                  setMobileSettingsOpen(false);
                  window.dispatchEvent(new CustomEvent('smriti_trigger_pwa_install'));
                }}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-amber-50 text-amber-950 border border-amber-300 font-bold text-xs flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#C85A32]" />
                <span>{isHindi ? "ऐप फोन पर इंस्टॉल करें" : "Install App to Home Screen"}</span>
              </button>
            </div>

            {/* Logout / Exit */}
            <div className="pt-2 border-t border-amber-900/10">
              {isCaregiverAuth ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSettingsOpen(false);
                    navigate('/caregiver');
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4 text-emerald-700" />
                  <span>Return to Caregiver Portal</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileSettingsOpen(false);
                    logoutPatient();
                    navigate('/');
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-rose-50 text-[#C0392B] border border-rose-200 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isHindi ? "लॉग आउट" : "Log Out"}</span>
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Memory of Home Ambient Modal */}
      <MemoryOfHomeModal
        isOpen={memoryModalOpen}
        onClose={() => setMemoryModalOpen(false)}
        selectedStateId={selectedStateId}
        onSelectState={handleSelectState}
        patientName={activePatient?.name || 'Elder'}
      />

      {/* Voice Roles & Subtitles Configuration Modal */}
      <VoiceSettingsModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
      />

    </div>
  );
}
