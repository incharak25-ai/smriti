import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import PatientNavShell from '../../components/patient/PatientNavShell';
import StoryViewer from '../../components/stories/StoryViewer';
import DiaryRecorderModal from '../../components/memories/DiaryRecorderModal';
import YesterdayMemoryCard from '../../components/memories/YesterdayMemoryCard';
import PersonalMemoryTimeline from '../../components/memories/PersonalMemoryTimeline';
import AskSaathiPanel from '../../components/memories/AskSaathiPanel';
import { fetchMemoryTimelineApi } from '../../services/api';
import { INITIAL_STORIES } from '../../data/mockStories';
import {
  Sparkles,
  Heart,
  Plus,
  Play,
  MapPin,
  ShieldCheck,
  X,
  Check,
  Upload,
  Image as ImageIcon,
  Mic,
  Video,
  Clock,
  Film,
  MessageCircleHeart
} from 'lucide-react';

export default function MyStories({ initialView = 'memory-bank' }) {
  const { t, i18n } = useTranslation();
  const { activePatient, loadPatientPhotos, addPatientPhoto } = useApp();
  const resolvedPatientId = activePatient?._id || activePatient?.id || 'default';

  const [activeSection, setActiveSection] = useState(initialView || 'memory-bank'); // 'memory-bank' | 'ask-saathi' | 'stories'
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [recorderMode, setRecorderMode] = useState('voice');
  const [timelineData, setTimelineData] = useState({ timelineDays: [], entries: [], summaries: [], stats: {} });
  const [isTimelineLoading, setIsTimelineLoading] = useState(false);
  const [timelineSearch, setTimelineSearch] = useState('');
  const [timelineTypeFilter, setTimelineTypeFilter] = useState('all');
  const [highlightedEntryId, setHighlightedEntryId] = useState(null);
  const [memoryRefreshKey, setMemoryRefreshKey] = useState(0);

  useEffect(() => {
    if (initialView) {
      setActiveSection(initialView);
    }
  }, [initialView]);

  const loadTimeline = useCallback(async () => {
    if (!resolvedPatientId) return;
    setIsTimelineLoading(true);
    try {
      const data = await fetchMemoryTimelineApi(resolvedPatientId, {
        type: timelineTypeFilter,
        q: timelineSearch,
        lang: i18n.language || 'en'
      });
      setTimelineData(data);
    } catch (err) {
      console.warn('[MyStories] Could not load memory timeline:', err.message);
    } finally {
      setIsTimelineLoading(false);
    }
  }, [resolvedPatientId, timelineTypeFilter, timelineSearch, i18n.language]);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline, memoryRefreshKey]);

  const handleOpenRecorder = (mode = 'voice') => {
    setRecorderMode(mode);
    setRecorderOpen(true);
  };

  const handleEntrySaved = (res) => {
    setMemoryRefreshKey(prev => prev + 1);
    if (res?.entry?._id) {
      setHighlightedEntryId(res.entry._id);
    }
    setActiveSection('memory-bank');
  };

  const [stories, setStories] = useState(() => {
    try {
      const saved = localStorage.getItem('smriti_user_stories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const initialIds = new Set(INITIAL_STORIES.map(s => s.id));
          const custom = parsed.filter(s => !initialIds.has(s.id));
          return [...INITIAL_STORIES, ...custom];
        }
      }
    } catch (e) {}
    return INITIAL_STORIES;
  });

  const [activeStory, setActiveStory] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New story form state for family uploads
  const [newTitle, setNewTitle] = useState('');
  const [newYear, setNewYear] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newContributor, setNewContributor] = useState('Dr. Ananya Sharma (Daughter)');
  const [newNarrative, setNewNarrative] = useState('');
  const [newPrompt, setNewPrompt] = useState('');
  const [newEmoji, setNewEmoji] = useState('📸');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newCategory, setNewCategory] = useState('milestones');
  const [newVoiceNote, setNewVoiceNote] = useState('');
  const [consentAgreed, setConsentAgreed] = useState(true);

  // 1. Sync & pull any photos saved in the backend MongoDB database
  useEffect(() => {
    let isMounted = true;
    if ((activePatient?.id || activePatient?._id) && typeof loadPatientPhotos === 'function') {
      const pId = activePatient.id || activePatient._id;
      loadPatientPhotos(pId).then(dbPhotos => {
        if (isMounted && Array.isArray(dbPhotos) && dbPhotos.length > 0) {
          const backendStories = dbPhotos.map(p => ({
            id: p._id || p.id || `db-photo-${Date.now()}`,
            title: p.title || 'Family Memory',
            year: p.year || 'Heritage',
            location: p.location || 'Assam',
            era: p.year ? `${String(p.year).slice(0, 3)}0s` : 'Family',
            category: 'milestones',
            contributor: p.taggedName ? `${p.taggedName} (${p.relation || 'Family'})` : 'Family Member',
            coverImage: p.photoUrl,
            photoUrl: p.photoUrl,
            fallbackEmoji: '📸',
            familyQuote: `"${(p.description || p.audioPrompt || p.title || '').slice(0, 75)}..."`,
            narrative: p.description || p.audioPrompt || `A cherished family photograph of ${p.taggedName || 'our loved ones'}.`,
            reflectionPrompts: [
              p.audioPrompt || 'What do you remember most about this moment?',
              'Who was with you on that special day?'
            ],
            verifiedFacts: {
              contributor: p.taggedName || 'Family Member',
              date: p.year
            }
          }));

          setStories(prev => {
            const existingIds = new Set(prev.map(s => s.id));
            const newFromDb = backendStories.filter(s => !existingIds.has(s.id));
            if (newFromDb.length > 0) {
              return [...newFromDb, ...prev];
            }
            return prev;
          });
        }
      }).catch(e => console.warn('Could not load backend photos:', e));
    }
    return () => { isMounted = false; };
  }, [activePatient, loadPatientPhotos]);

  // Filtered stories
  const filteredStories = useMemo(() => {
    if (selectedFilter === 'all') return stories;
    return stories.filter(s => s.category === selectedFilter);
  }, [stories, selectedFilter]);

  // Handle actual file upload from user's filesystem
  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPhotoUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveNewStory = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newNarrative.trim()) return;

    const newStory = {
      id: `story-${Date.now()}`,
      title: newTitle.trim(),
      year: newYear.trim() || 'Precious Memory',
      location: newLocation.trim() || 'Home',
      era: newYear.slice(0, 4) ? `${newYear.slice(0, 3)}0s` : 'Family Heritage',
      category: newCategory || 'milestones',
      contributor: newContributor.trim() || 'Family Member',
      coverImage: newPhotoUrl || null,
      photoUrl: newPhotoUrl || null,
      isOriginalPhotograph: Boolean(newPhotoUrl),
      fallbackEmoji: newEmoji,
      familyQuote: `"${newNarrative.slice(0, 75)}..."`,
      voiceNote: newVoiceNote.trim() ? {
        author: newContributor.trim() || 'Family Member',
        relation: 'Family',
        message: newVoiceNote.trim(),
        duration: '0:25',
        recordedDate: 'Today'
      } : null,
      narrative: newNarrative.trim(),
      reflectionPrompts: [
        newPrompt.trim() || 'What do you remember most warmly about this day?',
        'Who was standing with you during this moment?'
      ],
      verifiedFacts: {
        submittedBy: newContributor,
        dateAdded: new Date().toLocaleDateString(),
        consentGiven: consentAgreed
      }
    };

    // 1. Optimistic & LocalStorage persistence
    const updated = [newStory, ...stories];
    setStories(updated);
    try {
      localStorage.setItem('smriti_user_stories', JSON.stringify(updated));
    } catch (err) {}

    // 2. Genuine MongoDB backend persistence
    if (activePatient?.id || activePatient?._id) {
      const pId = activePatient.id || activePatient._id;
      if (typeof addPatientPhoto === 'function' && newPhotoUrl) {
        try {
          await addPatientPhoto(pId, {
            photoUrl: newPhotoUrl,
            title: newTitle.trim(),
            taggedName: newContributor,
            relation: 'Family',
            year: newYear.trim() || '2024',
            location: newLocation.trim() || 'Assam',
            description: newNarrative.trim(),
            audioPrompt: newPrompt.trim() || newTitle.trim(),
            dpdpConsentGiven: true
          });
        } catch (apiErr) {
          console.warn('Backend photo save warning:', apiErr.message);
        }
      }
    }

    setIsAddModalOpen(false);
    // Reset form
    setNewTitle('');
    setNewYear('');
    setNewLocation('');
    setNewNarrative('');
    setNewPrompt('');
    setNewPhotoUrl('');
  };

  return (
    <PatientNavShell pageTitle={t('stories.pageTitle', 'My Stories')}>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
        {/* Header Hero Banner — Cinematic Documentary Presentation */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 text-white p-8 md:p-10 shadow-2xl border border-stone-700/60">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 backdrop-blur-md border border-amber-400/30 text-amber-200 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t('stories.badge', 'Cinematic Family Memory Theater')}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-serif font-black tracking-tight leading-tight text-white">
              {t('stories.heroTitle', 'Your Life, Your Memories, Your Family')}
            </h1>

            <p className="text-stone-300 text-sm md:text-base leading-relaxed font-sans">
              {t(
                'stories.heroDesc',
                'Step into cinematic memory films created from authentic family photographs, milestones, and personal voice recollections. Guided by natural narration and preserved with family historical truth.'
              )}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleOpenRecorder('voice')}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>Tell Me About My Day</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenRecorder('video')}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 border border-amber-400/40 font-bold text-sm shadow-xl transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Video className="w-4 h-4 text-amber-300" />
                <span>Video Diary</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('ask-saathi')}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-sm shadow-xl transition-all cursor-pointer"
              >
                <MessageCircleHeart className="w-4 h-4 text-amber-300" />
                <span>Ask Saathi</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-stone-950/60 hover:bg-stone-950/80 text-stone-200 border border-white/15 font-bold text-xs sm:text-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t('stories.addStoryBtn', 'Upload Family Photo')}</span>
              </button>

              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-stone-950/60 px-3.5 py-2 rounded-xl backdrop-blur-md border border-emerald-500/30">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{t('stories.anchoredTruth', '100% Anchored in Authentic Family Archives')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Section Switcher: My Memories | Ask Saathi | My Life Stories */}
        <div className="flex flex-wrap items-center gap-2.5">
          {[
            { id: 'memory-bank', label: 'My Memories', icon: Clock },
            { id: 'ask-saathi', label: 'Ask Saathi', icon: Sparkles },
            { id: 'stories', label: 'My Life Stories', icon: Film }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-stone-900 text-white shadow-md ring-2 ring-amber-400/50'
                    : 'bg-[#FDFBF7] text-stone-700 border border-amber-900/15 hover:bg-amber-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-[#C85A32]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* SECTION 1: PERSONAL MEMORY BANK (Yesterday's Greeting + Timeline + AI Summaries) */}
        {activeSection === 'memory-bank' && (
          <div className="space-y-6">
            <YesterdayMemoryCard
              patientId={resolvedPatientId}
              variant="light"
              refreshKey={memoryRefreshKey}
              onRecordClick={handleOpenRecorder}
            />

            <PersonalMemoryTimeline
              patientId={resolvedPatientId}
              timelineData={timelineData}
              isLoading={isTimelineLoading}
              searchQuery={timelineSearch}
              onSearchChange={setTimelineSearch}
              typeFilter={timelineTypeFilter}
              onTypeFilterChange={setTimelineTypeFilter}
              highlightedEntryId={highlightedEntryId}
              onTimelineUpdated={() => setMemoryRefreshKey(prev => prev + 1)}
              onOpenRecorder={handleOpenRecorder}
            />
          </div>
        )}

        {/* SECTION 2: ASK SAATHI — CONVERSATIONAL MEMORY RETRIEVAL */}
        {activeSection === 'ask-saathi' && (
          <AskSaathiPanel
            patientId={resolvedPatientId}
            patientName={activePatient?.name || 'Friend'}
            onSelectMemoryEntry={(entryId) => {
              setHighlightedEntryId(entryId);
              setActiveSection('memory-bank');
            }}
          />
        )}

        {/* SECTION 3: EXISTING FAMILY MEMORY FILMS & STORIES (100% PRESERVED) */}
        {activeSection === 'stories' && (
        <>
        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {[
            { id: 'all', label: t('stories.filterAll', 'All Stories'), emoji: '🎞️' },
            { id: 'milestones', label: t('stories.filterMilestones', 'Milestones & Celebrations'), emoji: '🎉' },
            { id: 'travel', label: t('stories.filterTravel', 'Family Trips & Journeys'), emoji: '🌄' },
            { id: 'festivals', label: t('stories.filterFestivals', 'Cultural Festivals'), emoji: '🪔' },
            { id: 'recipes', label: t('stories.filterRecipes', 'Heritage Recipes'), emoji: '🍲' },
            { id: 'songs', label: t('stories.filterSongs', 'Favorite Songs'), emoji: '🎵' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedFilter(tab.id)}
              className={`px-5 py-2.5 rounded-2xl text-xs md:text-sm font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                selectedFilter === tab.id
                  ? 'bg-gradient-to-r from-[#C85A32] to-[#B85026] text-white shadow-md ring-1 ring-amber-300/40'
                  : 'bg-[#FDFBF7] hover:bg-amber-100/60 text-stone-700 border border-amber-900/15'
              }`}
            >
              <span>{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Story Grid — Cinematic Documentary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStories.map(story => {
            const activeTitle = (i18n.language === 'hi' && story.hindiTitle)
              ? story.hindiTitle
              : (i18n.language === 'as' && story.assameseTitle)
              ? story.assameseTitle
              : story.title;

            const isOriginalPhoto = Boolean(story.coverImage || story.photoUrl);

            return (
              <div
                key={story.id}
                className="group flex flex-col justify-between rounded-3xl bg-[#FDFBF7] border border-amber-900/15 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden hover:-translate-y-1 relative"
              >
                <div>
                  {/* Card Image Stage — Film Letterbox Framing */}
                  <div className="relative aspect-[16/10] bg-stone-900 flex items-center justify-center overflow-hidden">
                    {story.coverImage || story.photoUrl ? (
                      <img
                        src={story.coverImage || story.photoUrl}
                        alt={activeTitle}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                    ) : (
                      <div className="text-6xl group-hover:scale-110 transition-transform duration-500 select-none">
                        {story.fallbackEmoji || '📸'}
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-950/20 to-transparent pointer-events-none" />

                    <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-stone-950/80 backdrop-blur-md text-amber-200 text-xs font-bold border border-white/15">
                      {story.year}
                    </div>

                    <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-stone-950/80 backdrop-blur-md border border-white/15 text-[10px] font-bold text-stone-200 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>{isOriginalPhoto ? 'Original Photo' : 'Artistic Reconstruction'}</span>
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                      <span className="flex items-center gap-1 font-medium text-stone-200">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        <span className="truncate max-w-[200px]">{story.location}</span>
                      </span>
                      <span className="text-[11px] font-mono text-amber-300/80">
                        {story.era}
                      </span>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-amber-900 font-semibold">
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        <span className="truncate">{story.contributor}</span>
                      </div>
                      <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-full font-bold">
                        Archival Record
                      </span>
                    </div>

                    <h3 className="font-serif font-black text-xl text-stone-900 leading-snug group-hover:text-[#C85A32] transition-colors">
                      {activeTitle}
                    </h3>

                    <p className="text-stone-600 text-xs md:text-sm line-clamp-3 leading-relaxed font-sans italic">
                      "{story.familyQuote || story.narrative}"
                    </p>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-6 pt-0">
                  <button
                    onClick={() => setActiveStory(story)}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#C85A32] to-[#B85026] hover:from-[#B5502E] hover:to-[#A03E18] text-white font-bold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>{t('stories.watchScene', 'View Family Memory Film')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        </>
        )}

        {/* Diary Recorder Modal (Voice Diary + Video Diary + Speech-to-Text) */}
        <DiaryRecorderModal
          isOpen={recorderOpen}
          initialMode={recorderMode}
          patientId={resolvedPatientId}
          onClose={() => setRecorderOpen(false)}
          onSaved={handleEntrySaved}
          onViewMemories={(entryId) => {
            if (entryId) setHighlightedEntryId(entryId);
            setActiveSection('memory-bank');
          }}
        />

        {/* Modal: Add Family Story (Caregiver & Family upload) */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm animate-fade-in">
            <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 md:p-8 rounded-3xl bg-[#FFFDF9] text-stone-900 border border-amber-900/20 shadow-2xl space-y-6">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="absolute top-6 right-6 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-xs uppercase tracking-wider font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                  {t('stories.contributeModalTag', 'Family Contribution')}
                </span>
                <h2 className="text-2xl font-serif font-bold text-stone-900 mt-2">
                  {t('stories.addNewStoryTitle', 'Add a Family Memory Story')}
                </h2>
                <p className="text-xs text-stone-600">
                  {t('stories.addNewStoryDesc', 'Upload a genuine family photograph and historical memories to preserve a cinematic archival record for your elder.')}
                </p>
              </div>

              <form onSubmit={handleSaveNewStory} className="space-y-4 text-xs md:text-sm">
                {/* File Upload for Actual Photograph */}
                <div className="p-4 rounded-2xl bg-amber-50/70 border-2 border-dashed border-amber-300 space-y-2">
                  <label className="block font-bold text-stone-800">
                    📸 {t('stories.formUploadPhoto', 'Upload Actual Photograph')}
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      accept="image/*"
                      id="story-image-upload"
                      onChange={handlePhotoFileChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="story-image-upload"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shadow-sm transition-all"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{newPhotoUrl ? 'Change Selected Photo' : 'Select Photo from Device'}</span>
                    </label>

                    {newPhotoUrl ? (
                      <div className="flex items-center gap-2">
                        <img
                          src={newPhotoUrl}
                          alt="Thumbnail"
                          className="w-12 h-12 rounded-xl object-cover border-2 border-amber-500 shadow-sm"
                        />
                        <span className="text-xs text-emerald-700 font-semibold">
                          ✓ Photo ready!
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-stone-500">
                        PNG, JPG, or WEBP photo
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    {t('stories.formStoryTitle', 'Story Title')} *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grandson Arjun's First Bihu Dance"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">
                      {t('stories.formYear', 'Year / Date')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Winter 1982 or 1995"
                      value={newYear}
                      onChange={(e) => setNewYear(e.target.value)}
                      className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-800 mb-1">
                      {t('stories.formLocation', 'Location')}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Jorhat, Assam"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-800 mb-1">
                      {t('stories.formContributor', 'Your Name & Relation')} *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Ananya Sharma (Daughter)"
                      value={newContributor}
                      onChange={(e) => setNewContributor(e.target.value)}
                      className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-800 mb-1">
                      Memory Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none bg-white font-medium"
                    >
                      <option value="milestones">Milestones & Celebrations</option>
                      <option value="travel">Family Trips & Journeys</option>
                      <option value="festivals">Cultural Festivals</option>
                      <option value="recipes">Heritage Recipes</option>
                      <option value="songs">Favorite Songs</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    {t('stories.formNarrative', 'The Family Story & Memory Details')} *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe what happened on that day, what people wore, who was there, and the feelings of joy or togetherness..."
                    value={newNarrative}
                    onChange={(e) => setNewNarrative(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Family Voice Note Message (Spoken to the elder)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Deuta, we are all thinking of you today! Remember to drink your warm ginger tea."
                    value={newVoiceNote}
                    onChange={(e) => setNewVoiceNote(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                  />
                  <p className="text-[11px] text-stone-500 mt-1">
                    This message will be spoken aloud in a natural, loving voice when the elder opens this memory.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    {t('stories.formPrompt', 'Reflection Question to Ask the Elder')}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Do you remember what song was playing that afternoon?"
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 focus:border-amber-600 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="consent_check"
                    checked={consentAgreed}
                    onChange={(e) => setConsentAgreed(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-stone-300 cursor-pointer"
                  />
                  <label htmlFor="consent_check" className="text-xs text-stone-700 leading-normal cursor-pointer select-none">
                    <span className="font-bold text-stone-900">Family Consent & Historical Accuracy:</span> I confirm this photograph and story are authentic personal family materials and provide consent for Ramesh's cognitive engagement and reminiscence.
                  </label>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    {t('stories.formEmoji', 'Story Motif Icon (Fallback)')}
                  </label>
                  <div className="flex items-center gap-2">
                    {['💒', '🌲', '🎓', '🪘', '🏡', '🚂', '🌸', '☕'].map(em => (
                      <button
                        type="button"
                        key={em}
                        onClick={() => setNewEmoji(em)}
                        className={`text-2xl p-2 rounded-xl transition-all cursor-pointer ${
                          newEmoji === em
                            ? 'bg-amber-200 border-2 border-amber-600 scale-110'
                            : 'bg-stone-100 hover:bg-stone-200'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-200">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-stone-600 hover:text-stone-900 font-semibold cursor-pointer"
                  >
                    {t('common.cancel', 'Cancel')}
                  </button>

                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t('stories.saveAndCreate', 'Save & Create Scene')}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Active Fullscreen Interactive Story Scene Viewer */}
        {activeStory && (
          <StoryViewer
            story={activeStory}
            onClose={() => setActiveStory(null)}
          />
        )}
      </div>
    </PatientNavShell>
  );
}
