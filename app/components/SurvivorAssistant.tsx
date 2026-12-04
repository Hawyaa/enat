'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaComments,
  FaTimes,
  FaPaperPlane,
  FaMicrophone,
  FaStop,
  FaVolumeUp,
  FaVolumeMute,
  FaShieldAlt,
  FaExclamationTriangle,
  FaHandsHelping,
  FaCheckCircle,
  FaTrash,
  FaLock,
  FaPlay,
  FaPause,
} from 'react-icons/fa';
import { SupportResource } from '@/lib/resourceTypes';
import { buildOfflineAssistantReply } from '@/lib/offlineSupport';
import { useLanguage } from '@/contexts/LanguageContext';

type AssistantLang = 'en' | 'am' | 'om';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  userAudioUrl?: string;
  userAudioDurationSec?: number;
  crisisLevel?: 'none' | 'elevated' | 'immediate';
  resources?: SupportResource[];
  offerHumanSupport?: boolean;
  groundingNote?: string | null;
}

interface RecordedVoiceClip {
  blob: Blob;
  url: string;
  mimeType: string;
  durationSec: number;
}

const OPENING_MESSAGES: Record<AssistantLang, string> = {
  en: "Hello. I'm your AI support assistant. You can talk to me about anything you need help with. Whether you need emotional support, healthcare, legal assistance, shelter, or simply someone to help you understand your options, I'm here to guide you. You can type or speak. You don't have to explain everything at once.",
  am: 'ሰላም። እኔ የከለላ የድጋፍ ረዳት ነኝ። ስሜታዊ ድጋፍ፣ ህክምና፣ የህግ እርዳታ፣ መጠለያ ወይም አማራጮችሽን ለመረዳት የምትፈልጊውን ማንኛውንም ነገር ማውራት ትችያለሽ። መጻፍ ወይም መናገር ትችያለሽ፤ ሁሉንም ነገር በአንድ ጊዜ ማስረዳት አይጠበቅብሽም።',
  om: "Akkam. Ani gargaaraa AI deeggarsa keetiiti. Waa'ee deeggarsa miiraa, yaala fayyaa, gargaarsa seeraa, bakka jireenyaa nagaa, ykn filannoowwan kee hubachuuf waan barbaaddu hunda na waliin haasa'uu dandeessa. Barreessuu ykn dubbachuu dandeessa; waan hunda al tokkotti ibsuun si hin barbaachisu.",
};

const PLACEHOLDERS: Record<AssistantLang, string> = {
  en: 'Type or tap the mic to speak...',
  am: 'በአማርኛ ይጻፉ ወይም ማይክሮፎኑን ይንኩ...',
  om: "Afaan Oromootiin barreessi ykn maayikii tuqi...",
};

export default function SurvivorAssistant() {
  const { language: appLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<AssistantLang>(appLanguage);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'opening',
      role: 'assistant',
      content: OPENING_MESSAGES[appLanguage],
    },
  ]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Voice Input & Telegram-style Preview (STT)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVoice, setRecordedVoice] = useState<RecordedVoiceClip | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const discardOnStopRef = useRef<boolean>(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const createdAudioUrlsRef = useRef<string[]>([]);

  // Voice Output (TTS)
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeakingId, setIsSpeakingId] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Consent-based human handoff
  const [showHandoffBox, setShowHandoffBox] = useState(false);
  const [handoffConsent, setHandoffConsent] = useState(false);
  const [handoffArea, setHandoffArea] = useState('');
  const [handoffSummary, setHandoffSummary] = useState('');
  const [handoffSubmitting, setHandoffSubmitting] = useState(false);
  const [confirmedCase, setConfirmedCase] = useState<{
    caseCode: string;
    orgNames: string[];
  } | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, showHandoffBox, confirmedCase]);

  useEffect(() => {
    const urls = createdAudioUrlsRef.current;
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const formatDuration = (sec: number) => {
    const safe = Math.max(0, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setIsPreviewPlaying(false);
    setPreviewProgress(0);
  };

  const deleteRecordedVoice = () => {
    stopPreviewAudio();
    if (recordedVoice) {
      URL.revokeObjectURL(recordedVoice.url);
      setRecordedVoice(null);
    }
  };

  const stopAudio = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setIsSpeakingId(null);
  };

  const speakText = async (
    messageId: string,
    text: string,
    langOverride?: AssistantLang
  ) => {
    stopAudio();
    setTtsNotice(null);
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setTtsNotice('Offline mode: read saved contacts below or dial 991 / 7755.');
      return;
    }
    setIsSpeakingId(messageId);
    try {
      const res = await fetch('/api/assistant/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: langOverride || language }),
      });

      if (res.status === 422) {
        setIsSpeakingId(null);
        setTtsNotice(
          'Voice playback is temporarily unavailable for this response; you can continue reading or typing.'
        );
        return;
      }

      if (!res.ok) {
        setIsSpeakingId(null);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setIsSpeakingId(null);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setIsSpeakingId(null);
      };
      await audio.play();
    } catch {
      setIsSpeakingId(null);
    }
  };

  const handleLanguageChange = (nextLang: AssistantLang) => {
    stopAudio();
    setLanguage(nextLang);
    setTtsNotice(null);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'opening') {
        return [{ id: 'opening', role: 'assistant', content: OPENING_MESSAGES[nextLang] }];
      }
      return prev;
    });
  };

  useEffect(() => {
    handleLanguageChange(appLanguage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appLanguage]);

  const sendMessageText = async (
    textToSend: string,
    voiceAttachment?: { url: string; durationSec: number }
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      ...(voiceAttachment
        ? {
            userAudioUrl: voiceAttachment.url,
            userAudioDurationSec: voiceAttachment.durationSec,
          }
        : {}),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const off = buildOfflineAssistantReply(trimmed, language);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: off.reply,
            crisisLevel: off.crisisLevel,
            resources: off.recommendedResources,
            groundingNote: off.groundingNote,
          },
        ]);
        return;
      }

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Assistant is unavailable right now.');
      }

      const activeResponseLang: AssistantLang =
        data.detectedLanguage === 'am' ||
        data.detectedLanguage === 'om' ||
        data.detectedLanguage === 'en'
          ? data.detectedLanguage
          : language;
      if (activeResponseLang !== language && !data.needsClarification) {
        setLanguage(activeResponseLang);
      }

      const botMsg: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        crisisLevel: data.crisisLevel,
        resources: Array.isArray(data.recommendedResources)
          ? data.recommendedResources
          : [],
        offerHumanSupport: Boolean(data.offerHumanSupport),
        groundingNote:
          typeof data.groundingNote === 'string' ? data.groundingNote : null,
      };
      setMessages((prev) => [...prev, botMsg]);

      if (autoSpeak) {
        speakText(botMsg.id, botMsg.content, activeResponseLang);
      }
    } catch {
      const off = buildOfflineAssistantReply(trimmed, language);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: off.reply,
          crisisLevel: off.crisisLevel,
          resources: off.recommendedResources,
          groundingNote: off.groundingNote,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const pickSupportedAudioMime = (): string => {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
      return 'audio/webm';
    }
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg',
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  };

  const getExtensionForMime = (mime: string): string => {
    const base = mime.split(';')[0].toLowerCase();
    if (base.includes('mp4')) return 'mp4';
    if (base.includes('ogg')) return 'ogg';
    if (base.includes('wav')) return 'wav';
    return 'webm';
  };

  const startVoiceInput = async () => {
    try {
      setErrorMsg(null);
      deleteRecordedVoice();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const chosenMime = pickSupportedAudioMime();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      discardOnStopRef.current = false;
      recordingStartedAtRef.current = Date.now();
      setRecordingSeconds(0);

      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(
          Math.max(0, Math.floor((Date.now() - recordingStartedAtRef.current) / 1000))
        );
      }, 300);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());

        if (discardOnStopRef.current) {
          discardOnStopRef.current = false;
          audioChunksRef.current = [];
          return;
        }

        const actualMime =
          recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - recordingStartedAtRef.current) / 1000)
        );
        if (blob.size < 100) {
          setErrorMsg('No audio was captured. Please hold a moment while speaking.');
          return;
        }
        const url = URL.createObjectURL(blob);
        setRecordedVoice({
          blob,
          url,
          mimeType: actualMime,
          durationSec: elapsed,
        });
      };

      recorder.start(250);
      setIsRecording(true);
    } catch {
      setErrorMsg('Please allow microphone access to record, or type your message.');
    }
  };

  const stopVoiceInput = () => {
    if (mediaRecorderRef.current && isRecording) {
      discardOnStopRef.current = false;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      discardOnStopRef.current = true;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const togglePreviewPlayback = async () => {
    if (!recordedVoice) return;
    if (isPreviewPlaying && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewPlaying(false);
      return;
    }

    stopAudio();
    if (!previewAudioRef.current) {
      const audio = new Audio(recordedVoice.url);
      previewAudioRef.current = audio;
      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setPreviewProgress((audio.currentTime / audio.duration) * 100);
        }
      };
      audio.onended = () => {
        setIsPreviewPlaying(false);
        setPreviewProgress(0);
        previewAudioRef.current = null;
      };
      audio.onerror = () => {
        setIsPreviewPlaying(false);
        setPreviewProgress(0);
        previewAudioRef.current = null;
      };
    }

    try {
      await previewAudioRef.current.play();
      setIsPreviewPlaying(true);
    } catch {
      setIsPreviewPlaying(false);
    }
  };

  const sendRecordedVoice = async () => {
    if (!recordedVoice || isTranscribing || sending) return;
    stopPreviewAudio();
    const clip = recordedVoice;
    setIsTranscribing(true);
    setErrorMsg(null);

    try {
      const ext = getExtensionForMime(clip.mimeType);
      const form = new FormData();
      form.append('audio', clip.blob, `voice.${ext}`);
      form.append('language', language);

      const res = await fetch('/api/assistant/transcribe', {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Speech recognition failed');

      if (!data.unclear && data.transcript) {
        createdAudioUrlsRef.current.push(clip.url);
        setRecordedVoice(null);
        await sendMessageText(data.transcript, {
          url: clip.url,
          durationSec: clip.durationSec,
        });
      } else {
        const retryMsg =
          language === 'am'
            ? 'ድምፅዎን በግልጽ መስማት አልቻልኩም። መልዕክቱን አዳምጠው እንደገና ይቅረጹ ወይም በጽሑፍ ይጻፉ።'
            : language === 'om'
            ? "Sagalee keessan qulqullinaan dhaga'uu hin dandeenye. Waraabicha dhaggeeffadhaatii irra deebi'aa waraabaa yookaan barreessaa."
            : 'Could not recognize words clearly in that recording. Listen back, delete & re-record, or type instead.';
        setErrorMsg(retryMsg);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Speech recognition failed. You can delete and try again or type.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const openHumanHandoff = () => {
    const userSummary = messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join(' ')
      .slice(0, 500);
    setHandoffSummary(userSummary);
    setShowHandoffBox(true);
    setConfirmedCase(null);
  };

  const submitHumanHandoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoffConsent || !handoffSummary.trim()) return;
    setHandoffSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/assistant/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: true,
          summary: handoffSummary,
          area: handoffArea,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to create case');
      setConfirmedCase({
        caseCode: data.caseCode,
        orgNames: (data.assignedOrganizations || []).map(
          (o: { name: string }) => o.name
        ),
      });
      setShowHandoffBox(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to connect right now.'
      );
    } finally {
      setHandoffSubmitting(false);
    }
  };

  const handleClearChat = () => {
    stopAudio();
    deleteRecordedVoice();
    createdAudioUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    createdAudioUrlsRef.current = [];
    setErrorMsg(null);
    setTtsNotice(null);
    setShowHandoffBox(false);
    setConfirmedCase(null);
    setMessages([
      {
        id: 'opening',
        role: 'assistant',
        content: OPENING_MESSAGES[language],
      },
    ]);
  };

  return (
    <>
      {/* Floating Button on Right Side */}
      {!isOpen && (
        <motion.button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Survivor Assistant"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="fixed bottom-6 right-5 z-40 inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-sm shadow-2xl border-2 border-white/70 hover:shadow-purple-500/40 transition-all"
        >
          <FaComments className="w-4 h-4 shrink-0" />
          <span>{t('assistant_ui.open_btn')}</span>
        </motion.button>
      )}

      {/* Conversational Assistant Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label={t('assistant_ui.title')}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[440px] max-h-[86vh] bg-white rounded-3xl border border-purple-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="px-4 py-3.5 bg-gradient-to-r from-purple-700 to-pink-600 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <FaShieldAlt className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold truncate">
                    {t('assistant_ui.title')}
                  </h2>
                  <p className="text-[11px] text-purple-100 truncate">
                    {t('assistant_ui.subtitle')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <select
                  value={language}
                  onChange={(e) =>
                    handleLanguageChange(e.target.value as AssistantLang)
                  }
                  aria-label="Assistant language"
                  className="bg-white/20 text-white text-xs font-bold rounded-lg px-2 py-1 border border-white/30 focus:outline-none [&>option]:text-gray-900"
                >
                  <option value="en">EN</option>
                  <option value="am">አማ (AM)</option>
                  <option value="om">OM</option>
                </select>

                <button
                  type="button"
                  onClick={() => setAutoSpeak((prev) => !prev)}
                  title={autoSpeak ? 'Disable auto voice' : 'Auto-speak replies'}
                  aria-label="Toggle automatic spoken responses"
                  className={`p-1.5 rounded-lg text-xs transition-colors ${
                    autoSpeak ? 'bg-white text-purple-700' : 'bg-white/15 text-white'
                  }`}
                >
                  {autoSpeak ? (
                    <FaVolumeUp className="w-3.5 h-3.5" />
                  ) : (
                    <FaVolumeMute className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                >
                  <FaTrash className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setIsOpen(false);
                  }}
                  aria-label="Close AI Survivor Assistant"
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white"
                >
                  <FaTimes className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Stop Audio Bar */}
            {isSpeakingId && (
              <div className="px-4 py-2 bg-purple-50 border-b border-purple-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-purple-800">
                  Speaking response...
                </span>
                <button
                  type="button"
                  onClick={stopAudio}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1"
                >
                  <FaStop className="w-2.5 h-2.5" />
                  <span>Stop Audio</span>
                </button>
              </div>
            )}

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-purple-50/30">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-2 ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        isUser
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-br-none'
                          : 'bg-white text-gray-800 border border-purple-100 rounded-bl-none'
                      }`}
                    >
                      {isUser && msg.userAudioUrl && (
                        <div className="mb-2 pb-2 border-b border-white/25 space-y-1">
                          <span className="text-[11px] font-semibold text-white/90 block">
                            Voice note ({formatDuration(msg.userAudioDurationSec || 1)})
                          </span>
                          <audio
                            controls
                            src={msg.userAudioUrl}
                            className="w-full h-8 rounded-lg"
                          />
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {!isUser && (
                        <div className="mt-2 pt-2 border-t border-purple-50 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              isSpeakingId === msg.id
                                ? stopAudio()
                                : speakText(msg.id, msg.content)
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:underline"
                          >
                            {isSpeakingId === msg.id ? (
                              <>
                                <FaStop className="w-2.5 h-2.5" />
                                <span>{t('assistant_ui.voice_stop')}</span>
                              </>
                            ) : (
                              <>
                                <FaVolumeUp className="w-3 h-3" />
                                <span>{t('assistant_ui.read_aloud')}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Crisis Alert Card */}
                    {msg.crisisLevel === 'immediate' && (
                      <div className="w-full p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-950 text-xs space-y-2">
                        <div className="flex items-center gap-2 font-bold">
                          <FaExclamationTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>{t('navigation.emergency')}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href="/emergency"
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold"
                          >
                            {t('ask_modal.danger_title')}
                          </Link>
                          <a
                            href="tel:991"
                            className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-bold"
                          >
                            {t('offline_banner.call_991')}
                          </a>
                          <a
                            href="tel:7755"
                            className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-bold"
                          >
                            {t('offline_banner.helpline_7755')}
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Verified RAG Resources */}
                    {msg.resources && msg.resources.length > 0 && (
                      <div className="w-full space-y-2">
                        <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                          Verified Directory Resources
                        </span>
                        {msg.resources.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-2xl bg-white border border-emerald-200 text-xs space-y-1 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-gray-900">
                                {r.organizationName}
                              </strong>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                                <FaCheckCircle className="w-2.5 h-2.5" />
                                Verified
                              </span>
                            </div>
                            <p className="text-gray-700">
                              <strong>Contact:</strong> {r.contactInfo}
                            </p>
                            <p className="text-gray-600 flex items-center gap-1">
                              {r.confidentialLocation && (
                                <FaLock className="w-2.5 h-2.5 text-purple-700 shrink-0" />
                              )}
                              <span>{r.location}</span>
                            </p>
                            <p className="text-[10px] text-gray-500">
                              Source: {r.sourceOfInfo} · Verified: {r.lastVerifiedDate}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Source Transparency / Directory Scope Note */}
                    {msg.groundingNote && (
                      <div className="w-full px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                        {msg.groundingNote}
                      </div>
                    )}

                    {/* Offer Human Assistance */}
                    {msg.offerHumanSupport && !confirmedCase && (
                      <button
                        type="button"
                        onClick={openHumanHandoff}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold hover:bg-purple-200 transition-colors"
                      >
                        <FaHandsHelping className="w-3.5 h-3.5" />
                        <span>Connect with Verified Human Support</span>
                      </button>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="bg-white border border-purple-100 rounded-2xl px-4 py-2.5 text-xs text-gray-500">
                    Listening and checking verified resources...
                  </div>
                </div>
              )}

              {/* Consent-Gated Human Handoff Form */}
              {showHandoffBox && (
                <form
                  onSubmit={submitHumanHandoff}
                  className="p-3.5 rounded-2xl bg-white border-2 border-purple-400 text-xs space-y-2.5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-gray-900">
                      Request Anonymous Human Support
                    </strong>
                    <button
                      type="button"
                      onClick={() => setShowHandoffBox(false)}
                      className="text-gray-400 hover:text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-gray-600">
                    Nothing is shared until you check consent below. You will receive a secret case code (no name or phone required).
                  </p>
                  <textarea
                    rows={2}
                    required
                    value={handoffSummary}
                    onChange={(e) => setHandoffSummary(e.target.value)}
                    placeholder="Brief summary of support needed..."
                    className="w-full p-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                  />
                  <input
                    type="text"
                    value={handoffArea}
                    onChange={(e) => setHandoffArea(e.target.value)}
                    placeholder="Approximate area (optional)"
                    className="w-full px-3 py-1.5 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                  />
                  <label className="flex items-start gap-2 cursor-pointer text-gray-800">
                    <input
                      type="checkbox"
                      checked={handoffConsent}
                      onChange={(e) => setHandoffConsent(e.target.checked)}
                      className="mt-0.5 rounded text-purple-600"
                    />
                    <span>
                      I consent to share this anonymous summary with matched verified organizations.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={!handoffConsent || handoffSubmitting}
                    className="w-full py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold disabled:opacity-50"
                  >
                    {handoffSubmitting
                      ? 'Creating anonymous case...'
                      : 'Confirm & Connect Anonymously'}
                  </button>
                </form>
              )}

              {/* Confirmed Case Output (only after backend 201) */}
              {confirmedCase && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <FaCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Anonymous case created: {confirmedCase.caseCode}</span>
                  </div>
                  <p>
                    Save your secret code <strong className="font-mono">{confirmedCase.caseCode}</strong>. Verified organizations matched:{' '}
                    {confirmedCase.orgNames.join(', ')}.
                  </p>
                  <Link
                    href="/my-case"
                    className="inline-block font-bold text-purple-700 hover:underline pt-1"
                  >
                    Open My Case →
                  </Link>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {errorMsg}
                </div>
              )}

              {ttsNotice && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                  {ttsNotice}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Footer Input & Quick Actions */}
            <footer className="p-3 bg-white border-t border-purple-100 flex flex-col gap-2">
              {isTranscribing && (
                <span className="text-[11px] font-semibold text-purple-700">
                  Processing your voice message...
                </span>
              )}

              {isRecording ? (
                <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-rose-50 border border-rose-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
                  <span className="text-xs font-bold text-rose-900 tabular-nums flex-1">
                    Recording {formatDuration(recordingSeconds)}
                  </span>
                  <button
                    type="button"
                    onClick={cancelVoiceRecording}
                    aria-label="Discard recording"
                    title="Delete recording"
                    className="p-2 rounded-xl bg-white text-rose-700 border border-rose-200 hover:bg-rose-100 shrink-0"
                  >
                    <FaTrash className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={stopVoiceInput}
                    aria-label="Stop and preview recording"
                    className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-700 shrink-0"
                  >
                    <FaStop className="w-3 h-3" />
                    <span>Preview</span>
                  </button>
                </div>
              ) : recordedVoice ? (
                <div className="flex items-center gap-2 px-2.5 py-2 rounded-2xl bg-purple-50 border border-purple-200">
                  <button
                    type="button"
                    onClick={togglePreviewPlayback}
                    aria-label={isPreviewPlaying ? 'Pause voice preview' : 'Play voice preview'}
                    className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 hover:bg-purple-700"
                  >
                    {isPreviewPlaying ? (
                      <FaPause className="w-3 h-3" />
                    ) : (
                      <FaPlay className="w-3 h-3 ml-0.5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="h-1.5 w-full rounded-full bg-purple-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all"
                        style={{ width: `${previewProgress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-purple-900 font-semibold mt-1">
                      <span>Listen before sending</span>
                      <span className="tabular-nums">{formatDuration(recordedVoice.durationSec)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={deleteRecordedVoice}
                    disabled={isTranscribing}
                    aria-label="Delete recorded voice"
                    title="Delete recording"
                    className="p-2 rounded-xl bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 disabled:opacity-50 shrink-0"
                  >
                    <FaTrash className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={sendRecordedVoice}
                    disabled={isTranscribing || sending}
                    aria-label="Send recorded voice"
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                  >
                    <FaPaperPlane className="w-3 h-3" />
                    <span>{isTranscribing ? 'Sending...' : 'Send'}</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessageText(input);
                  }}
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={startVoiceInput}
                    aria-label="Record voice message"
                    className="p-2.5 rounded-xl transition-colors shrink-0 bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
                  >
                    <FaMicrophone className="w-4 h-4" />
                  </button>

                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={PLACEHOLDERS[language]}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-500"
                  />

                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send message"
                    className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white disabled:opacity-50 shrink-0"
                  >
                    <FaPaperPlane className="w-4 h-4" />
                  </button>
                </form>
              )}

              <div className="flex items-center justify-between text-[11px] text-gray-500 px-1">
                <span>{t('report.badge')}</span>
                <div className="flex items-center gap-3">
                  <Link href="/resources" className="text-purple-700 hover:underline font-semibold">
                    {t('navigation.resources')}
                  </Link>
                  <button
                    type="button"
                    onClick={openHumanHandoff}
                    className="text-purple-700 hover:underline font-semibold"
                  >
                    {t('navigation.ask_for_help')}
                  </button>
                </div>
              </div>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
