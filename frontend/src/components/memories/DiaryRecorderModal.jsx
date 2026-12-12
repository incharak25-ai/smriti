import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  Video,
  FileText,
  Square,
  Pause,
  Play,
  RotateCcw,
  Check,
  CheckCircle2,
  X,
  Sparkles,
  Loader2,
  AlertCircle,
  Volume2,
  Lock,
  Users
} from 'lucide-react';
import {
  createMemoryEntryApi,
  transcribeMemoryMediaApi,
  getClientDateKey
} from '../../services/api';

const MOODS = [
  { id: '', emoji: '✨', label: 'Auto (If expressed)' },
  { id: 'Peaceful', emoji: '🕊️', label: 'Peaceful' },
  { id: 'Joyful', emoji: '😊', label: 'Joyful' },
  { id: 'Grateful', emoji: '🙏', label: 'Grateful' },
  { id: 'Nostalgic', emoji: '🕰️', label: 'Nostalgic' },
  { id: 'Reflective', emoji: '🌿', label: 'Reflective' }
];

function getSpeechLang(langCode) {
  if (!langCode) return 'en-IN';
  const c = langCode.toLowerCase();
  if (c.startsWith('hi')) return 'hi-IN';
  if (c.startsWith('as')) return 'as-IN';
  if (c.startsWith('kn')) return 'kn-IN';
  if (c.startsWith('bn')) return 'bn-IN';
  return 'en-IN';
}

export default function DiaryRecorderModal({
  isOpen,
  initialMode = 'voice',
  patientId,
  onClose,
  onSaved,
  onViewMemories
}) {
  const { i18n } = useTranslation();
  const activeLang = i18n.language || 'en';

  const [mode, setMode] = useState(initialMode); // 'voice' | 'video' | 'text'
  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [transcriptionSource, setTranscriptionSource] = useState('manual');
  const [mood, setMood] = useState('');
  const [sharedWithFamily, setSharedWithFamily] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const [recordedMimeType, setRecordedMimeType] = useState(null);

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeStatus, setTranscribeStatus] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedResult, setSavedResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [sttSupported, setSttSupported] = useState(false);

  const liveVideoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const recognitionRef = useRef(null);
  const isRecordingRef = useRef(false);
  const isPausedRef = useRef(false);
  const isTranscribingRef = useRef(false);
  const recordedUrlRef = useRef(null);

  useEffect(() => {
    recordedUrlRef.current = recordedUrl;
  }, [recordedUrl]);

  useEffect(() => {
    setMode(initialMode || 'voice');
  }, [initialMode, isOpen]);

  useEffect(() => {
    const SpeechRec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    setSttSupported(Boolean(SpeechRec));
  }, []);

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    setInterimTranscript('');
  };

  const stopMediaTracksAndRecognition = () => {
    isRecordingRef.current = false;
    isPausedRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopSpeechRecognition();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        t.onended = null;
        t.stop();
      });
      streamRef.current = null;
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopMediaTracksAndRecognition();
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current);
        recordedUrlRef.current = null;
      }
      setIsRecording(false);
      setIsPaused(false);
      setElapsedSeconds(0);
      setRecordedBlob(null);
      setRecordedUrl(null);
      setRecordedMimeType(null);
      setTitle('');
      setTranscript('');
      setInterimTranscript('');
      setMood('');
      setSharedWithFamily(false);
      setSavedResult(null);
      setErrorMsg('');
    }
    return () => {
      stopMediaTracksAndRecognition();
    };
  }, [isOpen]);

  const startSpeechRecognition = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = getSpeechLang(activeLang);

      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += `${text.trim()} `;
          } else {
            interimChunk += text;
          }
        }
        if (finalChunk) {
          setTranscript(prev => `${prev} ${finalChunk}`.replace(/\s+/g, ' ').trim());
          setTranscriptionSource('browser_speech');
        }
        setInterimTranscript(interimChunk);
      };

      rec.onerror = () => {
        // Keep MediaRecorder active even if browser STT has transient network/no-speech errors
      };

      rec.onend = () => {
        setInterimTranscript('');
        if (isRecordingRef.current && !isPausedRef.current && recognitionRef.current === rec) {
          try {
            rec.start();
          } catch (e) {}
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (e) {}
  };

  const startTimerInterval = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsedSeconds(prev => {
        if (prev >= 180) {
          handleStopRecording();
          return 180;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const handleStartRecording = async () => {
    setErrorMsg('');
    setSavedResult(null);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
      setRecordedBlob(null);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Your browser does not support audio/video recording. Please switch to Written Note.');
      return;
    }

    try {
      const constraints = mode === 'video'
        ? {
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
            audio: true
          }
        : { audio: true };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Detect hardware disconnection / interruption gracefully
      stream.getTracks().forEach(track => {
        track.onended = () => {
          if (isRecordingRef.current) {
            setErrorMsg('Recording was interrupted because the microphone or camera disconnected. Your captured portion has been preserved below.');
            handleStopRecording();
          }
        };
      });

      if (mode === 'video' && liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.muted = true;
        liveVideoRef.current.play().catch(() => {});
      }

      const candidateMimes = mode === 'video'
        ? ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
        : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];

      const supportedMime = candidateMimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
      const recorderOptions = supportedMime ? { mimeType: supportedMime } : {};
      if (mode === 'video') {
        recorderOptions.videoBitsPerSecond = 350000;
        recorderOptions.audioBitsPerSecond = 48000;
      }

      const recorder = new MediaRecorder(stream, recorderOptions);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onerror = (evt) => {
        console.error('[DiaryRecorderModal] MediaRecorder error:', evt);
        setErrorMsg('Recording stopped unexpectedly due to a device error. Any captured audio/video is preserved for preview.');
        handleStopRecording();
      };

      recorder.onstop = () => {
        const finalMime = supportedMime || (mode === 'video' ? 'video/webm' : 'audio/webm');
        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (blob.size > 0) {
          const objUrl = URL.createObjectURL(blob);
          setRecordedBlob(blob);
          setRecordedUrl(objUrl);
          setRecordedMimeType(finalMime);
        } else {
          setErrorMsg('No audio or video data was captured. Please try recording again or write a note.');
        }
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => {
            t.onended = null;
            t.stop();
          });
          streamRef.current = null;
        }
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = null;
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(300);
      setIsRecording(true);
      setIsPaused(false);
      isRecordingRef.current = true;
      isPausedRef.current = false;
      setElapsedSeconds(0);

      startTimerInterval();
      startSpeechRecognition();
    } catch (err) {
      console.error('[DiaryRecorderModal] Media permission error:', err);
      const isDenied = err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError';
      const isNotFound = err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError';
      if (isNotFound) {
        setErrorMsg(
          mode === 'video'
            ? 'No camera or microphone was detected on this device. You can switch to Written Note instead.'
            : 'No microphone was detected on this device. You can switch to Written Note instead.'
        );
      } else if (isDenied) {
        setErrorMsg(
          mode === 'video'
            ? 'Camera or microphone permission was denied. Please allow access in your browser bar or switch to Written Note.'
            : 'Microphone permission was denied. Please allow microphone access or type your memory below.'
        );
      } else {
        setErrorMsg(`Could not start ${mode} recording: ${err?.message || 'Device busy or unavailable.'}`);
      }
      setIsRecording(false);
      setIsPaused(false);
      isRecordingRef.current = false;
      isPausedRef.current = false;
    }
  };

  const handlePauseRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'recording') return;
    try {
      mediaRecorderRef.current.pause();
      isPausedRef.current = true;
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      stopSpeechRecognition();
    } catch (err) {
      setErrorMsg('Pause is not supported for this recording format on your browser.');
    }
  };

  const handleResumeRecording = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== 'paused') return;
    try {
      mediaRecorderRef.current.resume();
      isPausedRef.current = false;
      setIsPaused(false);
      startTimerInterval();
      startSpeechRecognition();
    } catch (err) {
      setErrorMsg('Could not resume recording.');
    }
  };

  const handleStopRecording = () => {
    isRecordingRef.current = false;
    isPausedRef.current = false;
    setIsRecording(false);
    setIsPaused(false);

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopSpeechRecognition();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }
  };

  const handleResetRecording = () => {
    stopMediaTracksAndRecognition();
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setRecordedMimeType(null);
    setElapsedSeconds(0);
    setIsRecording(false);
    setIsPaused(false);
    setErrorMsg('');
    setTranscribeStatus(null);
  };

  const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleAiTranscribe = async () => {
    if (!recordedBlob || isTranscribing || isTranscribingRef.current) return;

    if (recordedBlob.size < 64) {
      setErrorMsg('Recorded audio or video appears empty or too short. Please record at least 1 second of speech.');
      return;
    }

    isTranscribingRef.current = true;
    setIsTranscribing(true);
    setErrorMsg('');
    setTranscribeStatus(null);
    try {
      const dataUrl = await blobToBase64(recordedBlob);
      const res = await transcribeMemoryMediaApi(patientId, {
        mediaData: dataUrl,
        mimeType: recordedMimeType,
        language: activeLang,
        existingTranscript: transcript
      });
      if (res.transcript && res.transcript.trim()) {
        setTranscript(res.transcript.trim());
        setTranscriptionSource(res.source || 'gemini');
        if (res.source === 'gemini') {
          setTranscribeStatus({
            type: 'success',
            text: 'Transcribed with Gemini AI. Review or edit below before saving.'
          });
        } else {
          setTranscribeStatus({
            type: 'info',
            text: res.message || 'Preserved live Speech-to-Text transcript. You can edit it below before saving.'
          });
        }
      } else {
        setErrorMsg(
          res.message ||
          'AI server transcription requires GEMINI_API_KEY in backend/.env. Live browser Speech-to-Text or manual transcript editing is ready to use.'
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not transcribe recording.');
    } finally {
      isTranscribingRef.current = false;
      setIsTranscribing(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (isRecording) {
      handleStopRecording();
      return;
    }
    const cleanTranscript = transcript.trim();
    if (!cleanTranscript && !recordedBlob) {
      setErrorMsg('Please record a voice/video diary or write a few words about your day.');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    try {
      let mediaData = null;
      if (recordedBlob) {
        mediaData = await blobToBase64(recordedBlob);
      }
      const res = await createMemoryEntryApi(patientId, {
        entryType: mode,
        title: title.trim() || undefined,
        transcript: cleanTranscript,
        transcriptionSource: cleanTranscript ? transcriptionSource : 'none',
        language: activeLang,
        mood,
        sharedWithFamily,
        mediaData,
        mediaMimeType: recordedMimeType,
        durationSeconds: elapsedSeconds,
        dateKey: getClientDateKey()
      });

      setSavedResult(res);
      if (onSaved) onSaved(res);
    } catch (err) {
      setErrorMsg(err.message || 'Could not save your memory entry. Please check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#FFFDF9] text-stone-900 border border-amber-900/20 shadow-2xl p-6 sm:p-8 space-y-5">
        <button
          type="button"
          onClick={() => {
            stopMediaTracksAndRecognition();
            onClose();
          }}
          className="absolute top-5 right-5 p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Confirmation View */}
        {savedResult ? (
          <div className="py-6 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto border-2 border-emerald-300">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-serif font-black text-stone-900">
                Memory Saved Safely!
              </h2>
              <p className="text-sm text-stone-600 max-w-md mx-auto">
                Your <strong>{savedResult.entry?.title}</strong> has been stored in your Personal Memory Bank
                {savedResult.entry?.sharedWithFamily ? ' and shared with your family.' : ' as a private memory.'}
              </p>
            </div>

            {savedResult.summary?.summaryText && (
              <div className="text-left p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
                <div className="text-[11px] font-black uppercase tracking-wider text-[#C85A32] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Today's AI Summary Updated</span>
                </div>
                <p className="text-sm text-stone-800 leading-relaxed">{savedResult.summary.summaryText}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onViewMemories && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewMemories(savedResult.entry?._id);
                  }}
                  className="px-6 py-3 rounded-2xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm shadow-md cursor-pointer"
                >
                  View in My Memories
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="space-y-1 pr-10">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-[#C85A32] bg-amber-100 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Personal Memory Bank</span>
              </span>
              <h2 className="text-2xl font-serif font-black text-stone-900 pt-1">
                Tell Me About My Day
              </h2>
              <p className="text-xs text-stone-600">
                Record a voice or video memory with one tap. You can pause, resume, preview, and choose whether to keep it private or share it with family.
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-stone-100 border border-stone-200">
              {[
                { id: 'voice', label: 'Voice Diary', icon: Mic },
                { id: 'video', label: 'Video Diary', icon: Video },
                { id: 'text', label: 'Written Note', icon: FileText }
              ].map(tab => {
                const Icon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      handleResetRecording();
                      setMode(tab.id);
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#C85A32] text-white shadow-sm'
                        : 'text-stone-700 hover:bg-white/70'
                    } ${isRecording ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isTranscribing && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#C85A32]" />
                <span>Uploading and transcribing your recording with backend AI...</span>
              </div>
            )}

            {transcribeStatus && !isTranscribing && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-medium flex items-start gap-2 ${
                  transcribeStatus.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{transcribeStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              {/* Voice or Video Capture Stage */}
              {mode !== 'text' && (
                <div className="rounded-2xl bg-stone-900 text-white p-4 sm:p-5 space-y-4 border border-stone-700">
                  {mode === 'video' && (
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-950 flex items-center justify-center border border-white/10">
                      {recordedUrl ? (
                        <video
                          src={recordedUrl}
                          controls
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <>
                          <video
                            ref={liveVideoRef}
                            playsInline
                            muted
                            className={`w-full h-full object-cover scale-x-[-1] ${isRecording ? 'block' : 'hidden'}`}
                          />
                          {!isRecording && (
                            <div className="text-center space-y-2 p-6 text-stone-300">
                              <Video className="w-10 h-10 mx-auto text-amber-300" />
                              <p className="text-xs sm:text-sm font-medium">
                                Tap "Start Recording" to open your camera and record a personal video diary.
                              </p>
                            </div>
                          )}
                        </>
                      )}
                      {isRecording && (
                        <div className={`absolute top-3 left-3 px-3 py-1 rounded-full text-white text-xs font-bold flex items-center gap-2 shadow ${isPaused ? 'bg-amber-600' : 'bg-rose-600/90'}`}>
                          <span className={`w-2 h-2 rounded-full bg-white ${isPaused ? '' : 'animate-ping'}`} />
                          <span>{isPaused ? 'PAUSED' : 'REC'} {formatTimer(elapsedSeconds)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === 'voice' && (
                    <div className="flex flex-col items-center justify-center py-4 space-y-3">
                      {recordedUrl ? (
                        <div className="w-full space-y-2">
                          <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                            <Volume2 className="w-4 h-4" />
                            <span>Preview Voice Recording ({formatTimer(elapsedSeconds)})</span>
                          </p>
                          <audio src={recordedUrl} controls className="w-full" />
                        </div>
                      ) : (
                        <>
                          <div
                            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                              isRecording && !isPaused
                                ? 'bg-rose-600 ring-8 ring-rose-500/30 animate-pulse'
                                : isPaused
                                  ? 'bg-amber-600 ring-4 ring-amber-400/30'
                                  : 'bg-amber-500/20 border border-amber-400/40'
                            }`}
                          >
                            <Mic className={`w-7 h-7 ${isRecording ? 'text-white' : 'text-amber-300'}`} />
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-mono font-bold text-amber-200">
                              {formatTimer(elapsedSeconds)}
                            </div>
                            <p className="text-xs text-stone-300">
                              {isPaused
                                ? 'Recording paused — tap Resume when ready'
                                : isRecording
                                  ? 'Listening... speak naturally about your day'
                                  : 'Tap Start Recording with one tap to share your day'}
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Live STT indicator */}
                  {isRecording && (
                    <div className="p-3 rounded-xl bg-stone-950/70 border border-amber-400/25 text-xs text-amber-100">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-amber-300 block mb-1">
                        {isPaused
                          ? 'Speech-to-Text Paused'
                          : sttSupported
                            ? 'Live Speech-to-Text Caption'
                            : 'Recording Media (Edit or review transcript below)'}
                      </span>
                      <p className="italic text-stone-200 min-h-[1.25rem]">
                        {interimTranscript || transcript || (sttSupported ? 'Speak clearly — your words appear here in real time...' : 'Recording in progress...')}
                      </p>
                    </div>
                  )}

                  {/* Recording Action Buttons (Start / Pause / Resume / Stop / Retake) */}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {!isRecording && !recordedUrl && (
                      <button
                        type="button"
                        onClick={handleStartRecording}
                        className="px-6 py-3 rounded-2xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95"
                      >
                        {mode === 'video' ? <Video className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{mode === 'video' ? 'Start Video Recording' : 'Start Recording'}</span>
                      </button>
                    )}

                    {isRecording && !isPaused && (
                      <button
                        type="button"
                        onClick={handlePauseRecording}
                        className="px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95"
                      >
                        <Pause className="w-4 h-4" />
                        <span>Pause</span>
                      </button>
                    )}

                    {isRecording && isPaused && (
                      <button
                        type="button"
                        onClick={handleResumeRecording}
                        className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Resume</span>
                      </button>
                    )}

                    {isRecording && (
                      <button
                        type="button"
                        onClick={handleStopRecording}
                        className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-all active:scale-95"
                      >
                        <Square className="w-4 h-4 fill-white" />
                        <span>Stop & Preview</span>
                      </button>
                    )}

                    {!isRecording && recordedUrl && (
                      <>
                        <button
                          type="button"
                          onClick={handleResetRecording}
                          className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-record</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleAiTranscribe}
                          disabled={isTranscribing}
                          className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/40 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {isTranscribing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          <span>{isTranscribing ? 'Transcribing...' : 'Transcribe with AI'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Title & Explicit Mood */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    Memory Title (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Morning Walk & Daughter's Call"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-3 rounded-xl border border-stone-300 text-sm focus:border-amber-600 focus:outline-none bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-800 mb-1">
                    Mood (Optional — only if expressed)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MOODS.map(m => (
                      <button
                        key={m.id || 'auto'}
                        type="button"
                        onClick={() => setMood(m.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border cursor-pointer transition-all ${
                          mood === m.id
                            ? 'bg-amber-100 border-amber-600 text-amber-950'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <span>{m.emoji}</span>
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Speech-to-Text Transcript Editor */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-stone-800">
                    Transcript {mode === 'text' ? '*' : '(Auto-transcribed & Editable)'}
                  </label>
                  {transcript && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {transcriptionSource === 'gemini'
                        ? 'AI Transcribed'
                        : transcriptionSource === 'browser_speech'
                          ? 'Speech-to-Text'
                          : 'Edited / Written'}
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={transcript}
                  onChange={(e) => {
                    setTranscript(e.target.value);
                    if (transcriptionSource === 'none') setTranscriptionSource('manual');
                  }}
                  placeholder="Share what happened today — e.g. Today I woke up at six, went walking with Ramesh, and my daughter called in the evening..."
                  className="w-full p-3.5 rounded-2xl border border-stone-300 text-sm leading-relaxed focus:border-amber-600 focus:outline-none bg-white"
                />
              </div>

              {/* Explicit Family Sharing Permission Toggle */}
              <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {sharedWithFamily ? (
                    <Users className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-5 h-5 text-stone-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-bold text-stone-900">
                      {sharedWithFamily ? 'Shared with Family & Caregivers' : 'Private Memory (Only visible to you)'}
                    </div>
                    <p className="text-[11px] text-stone-600">
                      {sharedWithFamily
                        ? 'Your family members and caregiver can see this recording. You can revoke sharing anytime.'
                        : 'By default, recordings stay strictly private unless you choose to share them.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSharedWithFamily(prev => !prev)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-all ${
                    sharedWithFamily
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-stone-800 border border-stone-300 hover:bg-stone-50'
                  }`}
                >
                  {sharedWithFamily ? 'Shared ✓' : 'Keep Private'}
                </button>
              </div>

              {/* Footer Submit */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => {
                    stopMediaTracksAndRecognition();
                    onClose();
                  }}
                  className="px-5 py-2.5 rounded-xl text-stone-600 hover:text-stone-900 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isRecording}
                  className="px-6 py-2.5 rounded-xl bg-[#C85A32] hover:bg-[#A03E18] text-white font-bold text-sm flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60 transition-all active:scale-95"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{isSaving ? 'Saving & Summarizing...' : 'Save Recording'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
