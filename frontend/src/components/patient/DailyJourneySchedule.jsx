import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useApp } from '../../context/AppContext';
import { speakWithRole } from '../../utils/voiceEngine';
import {
  Sun,
  Sunset,
  Moon,
  Clock,
  CheckCircle2,
  Circle,
  Volume2,
  ChevronRight
} from 'lucide-react';

export default function DailyJourneySchedule({ className = '' }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { activePatient, toggleReminder } = useApp();

  const now = new Date();
  const currentHour = now.getHours();

  // Highlight current segment
  const currentPhaseId = useMemo(() => {
    if (currentHour >= 6 && currentHour < 12) return 'morning';
    if (currentHour >= 12 && currentHour < 17) return 'afternoon';
    if (currentHour >= 17 && currentHour < 21) return 'evening';
    return 'night';
  }, [currentHour]);

  const [activeTab, setActiveTab] = useState(currentPhaseId);

  // Group patient's actual reminders by time of day
  const remindersByPhase = useMemo(() => {
    const list = activePatient?.todayReminders || [];
    const grouped = { morning: [], afternoon: [], evening: [], night: [] };

    list.forEach(rem => {
      let h = 9;
      if (rem.scheduledTime) {
        h = new Date(rem.scheduledTime).getHours();
      } else if (rem.time) {
        const m = rem.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
        if (m) {
          h = parseInt(m[1], 10);
          if (m[3]?.toUpperCase() === 'PM' && h < 12) h += 12;
          if (m[3]?.toUpperCase() === 'AM' && h === 12) h = 0;
        }
      }

      if (h >= 5 && h < 12) grouped.morning.push(rem);
      else if (h >= 12 && h < 17) grouped.afternoon.push(rem);
      else if (h >= 17 && h < 21) grouped.evening.push(rem);
      else grouped.night.push(rem);
    });

    return grouped;
  }, [activePatient?.todayReminders]);

  // Daily chapters
  const phases = [
    {
      id: 'morning',
      title: t('journey.morning', 'Morning'),
      timeRange: '07:00 AM – 11:00 AM',
      icon: Sun,
      color: 'amber',
      accentBg: 'bg-amber-500',
      badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
      activities: [
        {
          id: 'tea',
          type: 'lifestyle',
          title: t('journey.morningChai', 'Morning Tea & Peaceful Reflection'),
          desc: t('journey.morningChaiDesc', 'Enjoy warm tea, sunshine, and gentle room breeze in your 3D sanctuary.'),
          done: true
        },
        ...remindersByPhase.morning.map(rem => ({
          id: rem.id || rem._id,
          type: 'medication',
          title: rem.title || 'Morning Medicine',
          desc: `${rem.time || '09:00 AM'} • ${rem.dosage || 'With warm water'}`,
          done: rem.status === 'completed' || rem.acknowledged,
          reminderRef: rem
        })),
        {
          id: 'market_game',
          type: 'game',
          title: t('journey.gameMarket', 'Market Day Basket Game'),
          desc: t('journey.gameMarketDesc', 'Engage your memory by choosing fresh seasonal vegetables at the bazaar.'),
          route: '/patient/games/market-day-basket',
          done: false
        }
      ]
    },
    {
      id: 'afternoon',
      title: t('journey.afternoon', 'Afternoon'),
      timeRange: '12:00 PM – 04:00 PM',
      icon: Sun,
      color: 'sky',
      accentBg: 'bg-sky-500',
      badgeBg: 'bg-sky-100 text-sky-900 border-sky-300',
      activities: [
        {
          id: 'lunch',
          type: 'lifestyle',
          title: t('journey.lunchTitle', 'Nourishing Lunch & Hydration'),
          desc: t('journey.lunchDesc', 'Warm lentils, rice, vegetables, and refreshing lemon water.'),
          done: currentHour >= 14
        },
        ...remindersByPhase.afternoon.map(rem => ({
          id: rem.id || rem._id,
          type: 'medication',
          title: rem.title || 'Afternoon Medicine',
          desc: `${rem.time || '01:30 PM'} • ${rem.dosage || 'After lunch'}`,
          done: rem.status === 'completed' || rem.acknowledged,
          reminderRef: rem
        })),
        {
          id: 'story_wedding',
          type: 'story',
          title: t('journey.storyTitle', 'My Stories: The 1974 Wedding in Jorhat'),
          desc: t('journey.storyDesc', 'Listen to narrated family memories with classic photographs.'),
          route: '/patient/stories',
          done: false
        }
      ]
    },
    {
      id: 'evening',
      title: t('journey.evening', 'Evening'),
      timeRange: '05:00 PM – 08:00 PM',
      icon: Sunset,
      color: 'rose',
      accentBg: 'bg-rose-500',
      badgeBg: 'bg-rose-100 text-rose-900 border-rose-300',
      activities: [
        ...remindersByPhase.evening.map(rem => ({
          id: rem.id || rem._id,
          type: 'medication',
          title: rem.title || 'Evening Medicine',
          desc: `${rem.time || '06:00 PM'} • ${rem.dosage || 'Evening dose'}`,
          done: rem.status === 'completed' || rem.acknowledged,
          reminderRef: rem
        })),
        {
          id: 'sound_game',
          type: 'game',
          title: t('journey.soundGame', 'Sound & Rhythm Recall Game'),
          desc: t('journey.soundGameDesc', 'Hear traditional dhol, flute, and bells to exercise auditory recall.'),
          route: '/patient/games/sound-rhythm-match',
          done: false
        },
        {
          id: 'family_call',
          type: 'family',
          title: t('journey.familyConnect', 'Family Album & Photo Memories'),
          desc: t('journey.familyConnectDesc', 'Look through photos of children and grandchildren.'),
          route: '/patient/family',
          done: false
        }
      ]
    },
    {
      id: 'night',
      title: t('journey.night', 'Night'),
      timeRange: '08:30 PM – 10:00 PM',
      icon: Moon,
      color: 'indigo',
      accentBg: 'bg-indigo-500',
      badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-300',
      activities: [
        ...remindersByPhase.night.map(rem => ({
          id: rem.id || rem._id,
          type: 'medication',
          title: rem.title || 'Bedtime Medicine',
          desc: `${rem.time || '09:00 PM'} • ${rem.dosage || 'Before sleeping'}`,
          done: rem.status === 'completed' || rem.acknowledged,
          reminderRef: rem
        })),
        {
          id: 'sleep_music',
          type: 'lifestyle',
          title: t('journey.bedtimeRelax', 'Gentle Nighttime Ambience'),
          desc: t('journey.bedtimeRelaxDesc', 'Peaceful raga music and gratitude reflection before restful sleep.'),
          done: false
        }
      ]
    }
  ];

  const currentPhaseData = phases.find(p => p.id === activeTab) || phases[0];

  const handleSpeakItem = (item) => {
    const lang = i18n.language || 'en';
    const text = `${item.title}. ${item.desc}`;
    speakWithRole({ text, langCode: lang, role: 'reminder' });
  };

  return (
    <div className={`rounded-3xl bg-white border border-amber-900/10 shadow-xl overflow-hidden ${className}`}>
      {/* Top Banner */}
      <div className="px-6 py-5 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-900/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>{t('journey.timelineHeader', 'Daily Journey Schedule')}</span>
          </div>
          <h2 className="text-xl md:text-2xl font-serif font-bold text-stone-900">
            {t('journey.subtitle', 'A Day of Comfort, Connection & Wellness')}
          </h2>
        </div>

        {/* Phase switcher tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-amber-100/70 border border-amber-200/80">
          {phases.map(p => {
            const Icon = p.icon;
            const isSelected = p.id === activeTab;
            const isCurrent = p.id === currentPhaseId;

            return (
              <button
                key={p.id}
                onClick={() => setActiveTab(p.id)}
                className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'text-stone-700 hover:text-stone-950 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{p.title}</span>
                {isCurrent && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-amber-600'
                    } animate-ping`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Phase content */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${currentPhaseData.badgeBg}`}>
              {currentPhaseData.timeRange}
            </span>
            {currentPhaseData.id === currentPhaseId && (
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                ● {t('journey.nowHappening', 'Current Time')}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {currentPhaseData.activities.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-4 p-4 rounded-2xl border transition-all ${
                item.done
                  ? 'bg-emerald-50/50 border-emerald-200/80 text-stone-700'
                  : 'bg-stone-50/80 hover:bg-stone-50 border-stone-200 text-stone-900 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3 flex-1">
                <button
                  onClick={() => {
                    if (item.reminderRef) {
                      toggleReminder(item.reminderRef.id || item.reminderRef._id);
                    }
                  }}
                  className={`mt-0.5 p-1 rounded-full transition-transform active:scale-90 ${
                    item.done ? 'text-emerald-600' : 'text-stone-400 hover:text-stone-600'
                  }`}
                  title={item.done ? 'Completed' : 'Click to mark complete'}
                >
                  {item.done ? (
                    <CheckCircle2 className="w-5 h-5 fill-emerald-100" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm md:text-base">
                      {item.title}
                    </span>
                    {item.type === 'medication' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                        💊 {t('journey.medBadge', 'Medicine')}
                      </span>
                    )}
                    {item.type === 'game' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 border border-purple-300">
                        🧠 {t('journey.gameBadge', 'Mind Game')}
                      </span>
                    )}
                    {item.type === 'story' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300">
                        📖 {t('journey.storyBadge', 'Story')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs md:text-sm text-stone-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-center">
                <button
                  onClick={() => handleSpeakItem(item)}
                  className="p-2 rounded-xl text-stone-500 hover:text-amber-800 hover:bg-amber-100/60 transition-colors"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>

                {item.route && (
                  <button
                    onClick={() => navigate(item.route)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all active:scale-95"
                  >
                    <span>{t('journey.start', 'Open')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
