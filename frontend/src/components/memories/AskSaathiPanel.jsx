import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Send,
  Mic,
  Square,
  Volume2,
  Sparkles,
  Loader2,
  Video,
  FileText,
  ArrowUpRight,
  RotateCcw
} from 'lucide-react';
import { askSaathiMemoryApi, transcribeMemoryMediaApi } from '../../services/api';
import { speakWithRole, stopVoiceSpeech } from '../../utils/voiceEngine';

const STARTER_PROMPTS = [
  'What did I do yesterday?',
  'Who did I go walking with?',
  'When did my daughter call me?',
  'What have I done with Ramesh recently?',
  'Did I mention visiting a doctor?'
];

export default function AskSaathiPanel({
  patientId,
  patientName = 'Friend',
  onSelectMemoryEntry
}) {
  const { i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const firstName = patientName.split(' ')[0];

  const [messages, setMessages] = useState([
    {
      id: 'saathi-welcome',
      role: 'assistant',
      text: `Namaste ${firstName}! I am Saathi. Ask me anything about your voice diaries, video memories, daily summaries, or family moments — I will search your Personal Memory Bank and remind you warmly.`,
      matchedMemories: [],
      matchedSummaries: []
    }
  ]);

  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);

  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const handleSpeak = (msgId, text) => {
    if (speakingMsgId === msgId) {
      stopVoiceSpeech();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msgId);
    speakWithRole({
      text,
      langCode: lang,
      role: 'saathi',
      onStart: () => setSpeakingMsgId(msgId),
      onEnd: () => setSpeakingMsgId(null),
      onError: () => setSpeakingMsgId(null)
    });
  };

  const submitQuestion = async (rawText) => {
    const cleanQ = (rawText || query).trim();
    if (!cleanQ || isLoading || !patientId) return;

    setQuery('');
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: cleanQ
    };

    const nextHistory = messages
      .filter(m => m.id !== 'saathi-welcome')
      .slice(-6)
      .map(m => ({ role: m.role, content: m.text }));

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await askSaathiMemoryApi(patientId, {
        question: cleanQ,
        history: nextHistory,
        language: lang
      });

      const assistantMsg = {
        id: `saathi-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        matchedMemories: res.matchedMemories || [],
        matchedSummaries: res.matchedSummaries || [],
        source: res.source
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          isError: true,
          text: err.message || 'Unable to reach Saathi right now. Please ensure the backend server is running and try again.',
          matchedMemories: [],
          matchedSummaries: []
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const stopVoiceQuery = () => {
    setIsRecordingVoice(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch (e) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  };

  const handleToggleVoiceQuestion = async () => {
    if (isRecordingVoice) {
      stopVoiceQuery();
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.continuous = false;
        rec.interimResults = true;
        const langLower = lang.toLowerCase();
        rec.lang = langLower.startsWith('hi')
          ? 'hi-IN'
          : langLower.startsWith('as')
            ? 'as-IN'
            : langLower.startsWith('kn')
              ? 'kn-IN'
              : langLower.startsWith('bn')
                ? 'bn-IN'
                : 'en-IN';

        let latestTranscript = '';
        rec.onstart = () => setIsRecordingVoice(true);
        rec.onresult = (evt) => {
          latestTranscript = Array.from(evt.results).map(r => r[0].transcript).join(' ').trim();
          setQuery(latestTranscript);
        };
        rec.onerror = () => setIsRecordingVoice(false);
        rec.onend = () => {
          setIsRecordingVoice(false);
          if (latestTranscript) {
            submitQuestion(latestTranscript);
          }
        };
        recognitionRef.current = rec;
        rec.start();
        return;
      } catch (e) {}
    }

    // Fallback to MediaRecorder + backend transcription
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const rec = new MediaRecorder(stream, { mimeType });

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      rec.onstop = async () => {
        setIsRecordingVoice(false);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size > 500) {
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const stt = await transcribeMemoryMediaApi(patientId, {
                mediaData: reader.result,
                mimeType,
                language: lang
              });
              if (stt.transcript) {
                submitQuestion(stt.transcript);
              }
            } catch (err) {}
          };
          reader.readAsDataURL(blob);
        }
      };

      mediaRecorderRef.current = rec;
      rec.start(250);
      setIsRecordingVoice(true);
    } catch (err) {
      setIsRecordingVoice(false);
    }
  };

  return (
    <div className="rounded-3xl bg-[#FDFBF7] border border-amber-900/15 shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-serif font-black text-white">
              Ask Saathi — Conversational Memory Retrieval
            </h3>
            <p className="text-xs text-stone-300">
              Retrieves answers directly from your recorded voice & video diaries, daily summaries, and family albums
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            stopVoiceSpeech();
            setMessages([messages[0]]);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-stone-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Topic</span>
        </button>
      </div>

      {/* Starter Prompt Chips */}
      <div className="px-5 py-3 bg-amber-50/70 border-b border-amber-900/10 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider mr-1">
          Try asking:
        </span>
        {STARTER_PROMPTS.map(prompt => (
          <button
            key={prompt}
            type="button"
            onClick={() => submitQuestion(prompt)}
            className="px-3 py-1.5 rounded-full bg-white hover:bg-amber-100 text-stone-800 border border-amber-900/15 text-xs font-semibold cursor-pointer transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Conversation Messages */}
      <div className="p-5 sm:p-6 space-y-4 max-h-[460px] overflow-y-auto bg-[#FAF7F2]">
        {messages.map(msg => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}>
              <div
                className={`max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                  isUser
                    ? 'bg-[#C85A32] text-white rounded-br-sm font-medium'
                    : msg.isError
                      ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-bl-sm font-medium'
                      : 'bg-white text-stone-800 border border-stone-200 rounded-bl-sm'
                }`}
              >
                <p>{msg.text}</p>

                {!isUser && (
                  <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleSpeak(msg.id, msg.text)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C85A32] hover:text-[#A03E18] cursor-pointer"
                    >
                      <Volume2 className={`w-3.5 h-3.5 ${speakingMsgId === msg.id ? 'animate-pulse text-emerald-600' : ''}`} />
                      <span>{speakingMsgId === msg.id ? 'Speaking...' : 'Listen'}</span>
                    </button>
                    {msg.matchedMemories && msg.matchedMemories.length > 0 && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        Grounded in {msg.matchedMemories.length} {msg.matchedMemories.length === 1 ? 'memory' : 'memories'}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Grounded Source Memory Cards */}
              {!isUser && msg.matchedMemories && msg.matchedMemories.length > 0 && (
                <div className="w-full max-w-[92%] sm:max-w-[82%] grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-1">
                  {msg.matchedMemories.slice(0, 4).map(mem => (
                    <button
                      key={mem._id}
                      type="button"
                      onClick={() => onSelectMemoryEntry && onSelectMemoryEntry(mem._id, mem.dateKey)}
                      className="text-left p-3 rounded-2xl bg-white hover:bg-amber-50 border border-amber-900/15 shadow-2xs transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#C85A32] mb-1">
                        <span className="inline-flex items-center gap-1">
                          {mem.entryType === 'video' ? (
                            <Video className="w-3 h-3" />
                          ) : mem.entryType === 'voice' ? (
                            <Mic className="w-3 h-3" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                          <span>{mem.dateLabel || mem.dateKey} ({mem.dateKey})</span>
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-stone-500 group-hover:text-[#C85A32]">
                          Open <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                      <div className="font-bold text-xs text-stone-900 truncate">{mem.title}</div>
                      {mem.transcript && (
                        <p className="text-[11px] text-stone-600 line-clamp-2 mt-0.5 italic">
                          "{mem.transcript}"
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 bg-white px-4 py-2.5 rounded-2xl border border-stone-200 w-fit">
            <Loader2 className="w-4 h-4 animate-spin text-[#C85A32]" />
            <span>Saathi is searching your Personal Memory Bank...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion();
        }}
        className="p-4 bg-white border-t border-stone-200 flex items-center gap-2.5"
      >
        <button
          type="button"
          onClick={handleToggleVoiceQuestion}
          className={`p-3 rounded-2xl border font-bold flex items-center justify-center shrink-0 cursor-pointer transition-all ${
            isRecordingVoice
              ? 'bg-rose-600 text-white border-rose-700 animate-pulse'
              : 'bg-amber-50 hover:bg-amber-100 text-[#C85A32] border-amber-200'
          }`}
          title={isRecordingVoice ? 'Stop listening' : 'Ask Saathi by voice'}
        >
          {isRecordingVoice ? <Square className="w-5 h-5 fill-white" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask Saathi: e.g. What did I talk about yesterday?"
          className="flex-1 p-3 rounded-2xl border border-stone-300 text-sm text-stone-900 focus:border-[#C85A32] focus:outline-none bg-[#FAF7F2]"
        />

        <button
          type="submit"
          disabled={!query.trim() || isLoading}
          className="px-5 py-3 rounded-2xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 transition-all active:scale-95"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </div>
  );
}
