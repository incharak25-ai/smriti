import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  Video,
  FileText,
  Sparkles,
  Volume2,
  RefreshCw,
  Search,
  Edit3,
  Trash2,
  Check,
  X,
  Calendar,
  MapPin,
  Users,
  Clock,
  Loader2,
  Lock,
  Share2
} from 'lucide-react';
import {
  getApiMediaUrl,
  generateDailySummaryApi,
  updateMemoryEntryApi,
  deleteMemoryEntryApi,
  toggleMemorySharingApi
} from '../../services/api';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';

function formatDuration(secs = 0) {
  if (!secs || secs <= 0) return '';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PersonalMemoryTimeline({
  patientId,
  timelineData,
  isLoading,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  highlightedEntryId,
  onTimelineUpdated,
  onOpenRecorder
}) {
  const { i18n } = useTranslation();
  const lang = i18n.language || 'en';

  const [speakingId, setSpeakingId] = useState(null);
  const [refreshingDateKey, setRefreshingDateKey] = useState(null);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTranscript, setEditTranscript] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [togglingShareId, setTogglingShareId] = useState(null);

  const handleToggleSharing = async (entry) => {
    if (!patientId || togglingShareId) return;
    setTogglingShareId(entry._id);
    try {
      await toggleMemorySharingApi(patientId, entry._id, !entry.sharedWithFamily);
      if (onTimelineUpdated) onTimelineUpdated();
    } catch (err) {
      console.warn('Toggle sharing warning:', err.message);
    } finally {
      setTogglingShareId(null);
    }
  };

  useEffect(() => {
    if (highlightedEntryId) {
      const el = document.getElementById(`memory-entry-${highlightedEntryId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedEntryId, timelineData]);

  const handleSpeak = (id, text, role = 'narrator') => {
    if (!text) return;
    if (speakingId === id) {
      stopVoiceSpeech();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakWithRole({
      text,
      langCode: lang,
      role,
      onStart: () => setSpeakingId(id),
      onEnd: () => setSpeakingId(null),
      onError: () => setSpeakingId(null)
    });
  };

  const handleRegenerateSummary = async (dateKey) => {
    if (!patientId || refreshingDateKey) return;
    setRefreshingDateKey(dateKey);
    try {
      await generateDailySummaryApi(patientId, { dateKey, language: lang });
      if (onTimelineUpdated) onTimelineUpdated();
    } catch (err) {
      console.warn('Summary generation warning:', err.message);
    } finally {
      setRefreshingDateKey(null);
    }
  };

  const startEdit = (entry) => {
    setEditingEntryId(entry._id);
    setEditTitle(entry.title || '');
    setEditTranscript(entry.transcript || '');
  };

  const saveEdit = async (entryId) => {
    if (!patientId || isSavingEdit) return;
    setIsSavingEdit(true);
    try {
      await updateMemoryEntryApi(patientId, entryId, {
        title: editTitle,
        transcript: editTranscript,
        language: lang
      });
      setEditingEntryId(null);
      if (onTimelineUpdated) onTimelineUpdated();
    } catch (err) {
      console.warn('Update entry warning:', err.message);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (entryId) => {
    if (!patientId) return;
    if (!window.confirm('Remove this memory entry from your Personal Memory Bank?')) return;
    try {
      await deleteMemoryEntryApi(patientId, entryId, lang);
      if (onTimelineUpdated) onTimelineUpdated();
    } catch (err) {
      console.warn('Delete entry warning:', err.message);
    }
  };

  const days = timelineData?.timelineDays || [];
  const stats = timelineData?.stats || { totalEntries: 0, voiceCount: 0, videoCount: 0, totalDays: 0 };

  return (
    <div className="space-y-6">
      {/* Stats & Search / Filter Toolbar */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-amber-900/15 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 border border-amber-200">
              {stats.totalEntries} Total Memories
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white text-stone-700 border border-stone-200 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-[#C85A32]" />
              {stats.voiceCount} Voice Diaries
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white text-stone-700 border border-stone-200 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-amber-700" />
              {stats.videoCount} Video Diaries
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
              {stats.totalDays} Active {stats.totalDays === 1 ? 'Day' : 'Days'}
            </span>
          </div>

          {onOpenRecorder && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenRecorder('voice')}
                className="px-4 py-2 rounded-xl bg-[#C85A32] hover:bg-[#A03E18] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>+ Voice</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRecorder('video')}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Video className="w-3.5 h-3.5 text-amber-300" />
                <span>+ Video</span>
              </button>
            </div>
          )}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search transcripts, people, places, or moods..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-stone-300 bg-white text-sm text-stone-900 focus:border-[#C85A32] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'all', label: 'All Types' },
              { id: 'voice', label: 'Voice' },
              { id: 'video', label: 'Video' },
              { id: 'text', label: 'Notes' }
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => onTypeFilterChange(f.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-all ${
                  typeFilter === f.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-amber-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && days.length === 0 && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-amber-900/15 p-10 text-center text-stone-500 text-sm flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#C85A32]" />
          <span>Loading your Personal Memory Timeline...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && days.length === 0 && (
        <div className="rounded-3xl bg-[#FDFBF7] border border-amber-900/15 p-10 text-center space-y-3">
          <p className="font-serif text-xl font-bold text-stone-800">
            No matching memories found yet
          </p>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Record a daily voice diary or video diary to start building your chronological timeline and AI daily summaries.
          </p>
        </div>
      )}

      {/* Chronological Timeline grouped by Day */}
      {days.length > 0 && (
        <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-[2px] before:bg-gradient-to-b before:from-[#C85A32] before:via-amber-400 before:to-amber-200/40">
          {days.map(day => {
            const summary = day.summary;
            return (
              <div key={day.dateKey} className="relative space-y-4">
                {/* Timeline Golden Node */}
                <span className="absolute -left-[22px] sm:-left-[26px] top-1.5 w-4 h-4 rounded-full bg-[#C85A32] ring-4 ring-[#FAF7F2] shadow-sm" />

                {/* Day Heading */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#C85A32]" />
                    <h3 className="text-lg sm:text-xl font-serif font-black text-stone-900">
                      {day.dateLabel}
                    </h3>
                    <span className="text-xs font-mono text-stone-500 bg-stone-200/60 px-2 py-0.5 rounded-md">
                      {day.dateKey}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-stone-600">
                    {day.entries.length} {day.entries.length === 1 ? 'recording' : 'recordings'}
                  </span>
                </div>

                {/* AI-Generated Daily Summary Card */}
                <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-[#FFFDF9] to-orange-50/40 border border-amber-300/60 p-5 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#C85A32]" />
                      <span className="text-xs font-black uppercase tracking-wider text-[#C85A32]">
                        AI-Generated Daily Summary
                      </span>
                      {summary?.source === 'gemini' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Gemini AI
                        </span>
                      )}
                      {summary?.mood && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                          Mood: {summary.mood}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {summary?.summaryText && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(`sum-${day.dateKey}`, summary.summaryText, 'saathi')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-amber-100 text-stone-800 border border-amber-200 text-xs font-bold cursor-pointer"
                        >
                          <Volume2 className={`w-3.5 h-3.5 text-[#C85A32] ${speakingId === `sum-${day.dateKey}` ? 'animate-pulse' : ''}`} />
                          <span>{speakingId === `sum-${day.dateKey}` ? 'Speaking' : 'Listen'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRegenerateSummary(day.dateKey)}
                        disabled={refreshingDateKey === day.dateKey}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 text-xs font-semibold cursor-pointer disabled:opacity-60"
                        title="Generate or refresh daily summary"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshingDateKey === day.dateKey ? 'animate-spin text-[#C85A32]' : ''}`} />
                        <span>{summary ? 'Refresh' : 'Generate Summary'}</span>
                      </button>
                    </div>
                  </div>

                  {summary ? (
                    <>
                      <p className="text-sm text-stone-800 leading-relaxed">
                        {summary.summaryText}
                      </p>

                      {summary.highlights && summary.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {summary.highlights.map((h, i) => (
                            <span
                              key={i}
                              className="text-[11px] bg-white/90 text-stone-700 border border-amber-200/80 px-2.5 py-1 rounded-xl"
                            >
                              • {h}
                            </span>
                          ))}
                        </div>
                      )}

                      {((summary.peopleMentioned && summary.peopleMentioned.length > 0) ||
                        (summary.placesMentioned && summary.placesMentioned.length > 0)) && (
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-stone-600">
                          {summary.peopleMentioned?.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Users className="w-3.5 h-3.5 text-[#C85A32]" />
                              {summary.peopleMentioned.join(', ')}
                            </span>
                          )}
                          {summary.placesMentioned?.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                              {summary.placesMentioned.join(', ')}
                            </span>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-stone-500 italic">
                      Click "Generate Summary" to summarize this day's entries.
                    </p>
                  )}
                </div>

                {/* Entries for this Day */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {day.entries.map(entry => {
                    const isHighlighted = highlightedEntryId === entry._id;
                    const resolvedMedia = getApiMediaUrl(entry.mediaUrl);
                    const timeLabel = entry.recordedAt
                      ? new Date(entry.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : '';
                    const isEditing = editingEntryId === entry._id;

                    return (
                      <div
                        key={entry._id}
                        id={`memory-entry-${entry._id}`}
                        className={`rounded-3xl bg-[#FDFBF7] border p-5 shadow-xs space-y-3 transition-all ${
                          isHighlighted
                            ? 'border-[#C85A32] ring-2 ring-[#C85A32]/30 shadow-md'
                            : 'border-amber-900/15 hover:border-amber-700/30'
                        }`}
                      >
                        {/* Entry Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                entry.entryType === 'video'
                                  ? 'bg-stone-900 text-amber-300'
                                  : entry.entryType === 'voice'
                                    ? 'bg-[#C85A32]/15 text-[#C85A32]'
                                    : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {entry.entryType === 'video' ? (
                                <Video className="w-4 h-4" />
                              ) : entry.entryType === 'voice' ? (
                                <Mic className="w-4 h-4" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <h4 className="font-serif font-bold text-base text-stone-900 truncate">
                                {entry.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {timeLabel}
                                </span>
                                {entry.durationSeconds > 0 && (
                                  <span className="font-mono font-semibold text-stone-600">
                                    • {formatDuration(entry.durationSeconds)}
                                  </span>
                                )}
                                {entry.mood && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-900 font-semibold border border-amber-200/70">
                                    {entry.mood}
                                  </span>
                                )}
                                <span
                                  className={`px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-1 ${
                                    entry.sharedWithFamily
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-stone-100 text-stone-600 border border-stone-200'
                                  }`}
                                >
                                  {entry.sharedWithFamily ? <Users className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                                  <span>{entry.sharedWithFamily ? 'Shared with Family' : 'Private'}</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Share, Edit & Delete Controls */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={togglingShareId === entry._id}
                              onClick={() => handleToggleSharing(entry)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                entry.sharedWithFamily
                                  ? 'bg-emerald-50 text-emerald-800 hover:bg-rose-50 hover:text-rose-700 border border-emerald-200'
                                  : 'bg-stone-100 text-stone-700 hover:bg-emerald-50 hover:text-emerald-800 border border-stone-200'
                              }`}
                              title={entry.sharedWithFamily ? 'Revoke family sharing (make private)' : 'Share this memory with family & caregiver'}
                            >
                              <Share2 className="w-3 h-3" />
                              <span>{entry.sharedWithFamily ? 'Revoke' : 'Share'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(entry)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 cursor-pointer"
                              title="Edit title or transcript"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(entry._id)}
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Delete memory"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Playable Recorded Media (if audio or video was captured) */}
                        {resolvedMedia && entry.entryType === 'video' && (
                          <div className="rounded-2xl overflow-hidden bg-stone-950 border border-stone-800">
                            <video
                              src={resolvedMedia}
                              controls
                              preload="metadata"
                              className="w-full max-h-56 object-contain"
                            />
                          </div>
                        )}
                        {resolvedMedia && entry.entryType === 'voice' && (
                          <div className="p-2.5 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                            <audio src={resolvedMedia} controls preload="metadata" className="w-full h-9" />
                          </div>
                        )}

                        {/* Transcript / Inline Editor */}
                        {isEditing ? (
                          <div className="space-y-2 pt-1">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full p-2 rounded-xl border border-stone-300 text-xs font-bold bg-white"
                            />
                            <textarea
                              rows={3}
                              value={editTranscript}
                              onChange={(e) => setEditTranscript(e.target.value)}
                              className="w-full p-2 rounded-xl border border-stone-300 text-xs bg-white"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingEntryId(null)}
                                className="px-3 py-1 rounded-lg text-xs text-stone-600 hover:bg-stone-100 cursor-pointer flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Cancel</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSavingEdit}
                                onClick={() => saveEdit(entry._id)}
                                className="px-3 py-1 rounded-lg text-xs font-bold bg-[#C85A32] text-white cursor-pointer flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{isSavingEdit ? 'Saving...' : 'Save'}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {entry.transcript ? (
                              <div className="space-y-2">
                                <p className="text-sm text-stone-700 leading-relaxed bg-white p-3.5 rounded-2xl border border-stone-200/80">
                                  "{entry.transcript}"
                                </p>
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSpeak(`entry-${entry._id}`, entry.transcript, 'narrator')}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:text-[#A03E18] cursor-pointer"
                                  >
                                    <Volume2 className={`w-3.5 h-3.5 ${speakingId === `entry-${entry._id}` ? 'animate-pulse text-emerald-600' : ''}`} />
                                    <span>{speakingId === `entry-${entry._id}` ? 'Reading...' : 'Listen Aloud'}</span>
                                  </button>

                                  <span className="text-[10px] text-stone-400 font-semibold">
                                    {entry.transcriptionSource === 'gemini'
                                      ? 'AI Speech-to-Text'
                                      : entry.transcriptionSource === 'browser_speech'
                                        ? 'Voice Transcript'
                                        : 'Diary Note'}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-stone-400 italic">
                                Recorded {entry.entryType} memory (click edit to add a written note).
                              </p>
                            )}
                          </>
                        )}

                        {/* Entities, Activities & Tags */}
                        {((entry.activities && entry.activities.length > 0) ||
                          (entry.peopleMentioned && entry.peopleMentioned.length > 0) ||
                          (entry.placesMentioned && entry.placesMentioned.length > 0) ||
                          (entry.tags && entry.tags.length > 0)) && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-stone-100">
                            {(entry.activities || []).slice(0, 3).map(act => (
                              <span key={act} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                                ✦ {act}
                              </span>
                            ))}
                            {(entry.peopleMentioned || []).map(p => (
                              <span key={p} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
                                👤 {p}
                              </span>
                            ))}
                            {(entry.placesMentioned || []).map(pl => (
                              <span key={pl} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                📍 {pl}
                              </span>
                            ))}
                            {(entry.tags || []).slice(0, 3).map(tag => (
                              <span key={tag} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
