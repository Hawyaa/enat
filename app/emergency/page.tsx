"use client";

import { motion, AnimatePresence } from 'framer-motion';
import {
  FaExclamationTriangle,
  FaPhone,
  FaMapMarkerAlt,
  FaMicrophone,
  FaStop,
  FaPaperPlane,
  FaCheck,
  FaHeart,
} from 'react-icons/fa';
import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { stripFileMetadata } from '@/utils/stripMetadata';
import {
  buildEmergencySmsText,
  buildEmergencySmsUri,
  listTrustedContacts,
  removeTrustedContact,
  saveTrustedContact,
  TrustedContact,
} from '@/lib/offlineSupport';

declare global {
  interface Window {
    KelelaNativeSMS?: {
      sendSms: (phonesCsv: string, message: string) => boolean;
    };
  }
}

const FeedbackModal = ({ isOpen, title, message, type, onClose, primaryAction, secondaryAction }: any) => {
  const iconColor = type === 'success' ? 'text-emerald-600 bg-emerald-100' : type === 'warning' ? 'text-amber-600 bg-amber-100' : 'text-blue-600 bg-blue-100';
  const icon = type === 'success' ? <FaCheck className="w-7 h-7" /> : type === 'warning' ? <FaExclamationTriangle className="w-7 h-7" /> : <FaHeart className="w-7 h-7" />;
  const topBar = type === 'success' ? 'from-emerald-400 to-teal-500' : type === 'warning' ? 'from-amber-400 to-orange-500' : 'from-blue-400 to-indigo-500';
  const btnGradient = type === 'success' ? 'from-emerald-500 to-teal-600' : type === 'warning' ? 'from-amber-500 to-orange-600' : 'from-purple-600 to-pink-600';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[100]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] w-full max-w-md mx-4">
            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/60 overflow-hidden">
              <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${topBar}`} />
              <div className={`w-16 h-16 rounded-2xl ${iconColor} flex items-center justify-center mb-6 shadow-sm`}>{icon}</div>
              <h3 className="text-2xl font-black text-gray-900 leading-tight mb-3">{title}</h3>
              <p className="text-gray-600 text-lg leading-relaxed mb-8">{message}</p>
              <div className="flex gap-3">
                {secondaryAction && (<button onClick={secondaryAction.onClick} className="flex-1 px-5 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-2xl font-semibold transition-all">{secondaryAction.label}</button>)}
                <button onClick={primaryAction ? primaryAction.onClick : onClose} className={`flex-1 px-5 py-3.5 bg-gradient-to-r ${btnGradient} text-white rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl`}>{primaryAction ? primaryAction.label : 'OK'}</button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const SafetyCheckModal = ({ isOpen, question, onAnswer, timeLeft }: any) => {
  const [answer, setAnswer] = useState('');
  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onAnswer(answer.trim()); };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[9998]" />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ duration: 0.3 }} className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-full max-w-sm mx-4">
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-white/60 overflow-hidden relative">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Quick Question</h3>
                <span className="text-sm text-gray-600 font-mono bg-gray-100 px-3 py-1 rounded-full">{timeLeft}s</span>
              </div>
              <p className="text-gray-700 text-base mb-5 leading-relaxed">{question}</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <input type="text" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer..." className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-purple-500 transition-all" autoFocus />
                <div className="flex gap-3">
                  <button type="button" onClick={() => onAnswer('')} className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-2xl font-semibold transition-all">Skip</button>
                  <button type="submit" className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold transition-all shadow-lg">Send</button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default function EmergencyPage() {
  const { t } = useLanguage();
  const [isSOSActive, setIsSOSActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [textMessage, setTextMessage] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentAlertId, setCurrentAlertId] = useState<string | null>(null);
  const [recordingStatus, setRecordingStatus] = useState<'idle' | 'recording' | 'stopped'>('idle');
  const [feedbackModal, setFeedbackModal] = useState<any>({ isOpen: false });
  const [safetyCheckOpen, setSafetyCheckOpen] = useState(false);
  const [safetyCheckTime, setSafetyCheckTime] = useState(8);
  const [safetyCheckAnswered, setSafetyCheckAnswered] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>([]);
  const [showContactsBox, setShowContactsBox] = useState(true);
  const [contactNameDraft, setContactNameDraft] = useState('');
  const [contactPhoneDraft, setContactPhoneDraft] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const safetyCheckTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setTrustedContacts(listTrustedContacts());
    return () => {
      if (mediaRecorderRef.current?.state !== 'inactive') { mediaRecorderRef.current?.stop(); mediaRecorderRef.current?.stream?.getTracks().forEach(track => track.stop()); }
      if (safetyCheckTimerRef.current) clearInterval(safetyCheckTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (safetyCheckOpen && !safetyCheckAnswered) {
      setSafetyCheckTime(8);
      safetyCheckTimerRef.current = setInterval(() => {
        setSafetyCheckTime(prev => {
          if (prev <= 1) { handleSafetyCheckAnswer(''); return 0; }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (safetyCheckTimerRef.current) clearInterval(safetyCheckTimerRef.current); };
  }, [safetyCheckOpen, safetyCheckAnswered]);

  const fetchLocation = (): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve({ lat: -1.2921, lng: 36.8219 });
      navigator.geolocation.getCurrentPosition((position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }), () => resolve({ lat: -1.2921, lng: 36.8219 }), { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
    });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (event) => { if (event.data.size > 0) audioChunksRef.current.push(event.data); };
      mediaRecorderRef.current.onstop = () => { setAudioBlob(new Blob(audioChunksRef.current, { type: 'audio/wav' })); stream.getTracks().forEach(track => track.stop()); };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) { setError('Allow microphone access'); }
  };

  const stopRecording = () => { if (mediaRecorderRef.current && isRecording) { mediaRecorderRef.current.stop(); setIsRecording(false); } };

  const showFeedback = (title: string, message: string, type: string, actions?: any) => { setFeedbackModal({ isOpen: true, title, message, type, primaryAction: actions?.primary, secondaryAction: actions?.secondary }); };

  const handleSafetyCheckAnswer = (answer: string) => {
    setSafetyCheckAnswered(true);
    setSafetyCheckOpen(false);
    if (answer.toLowerCase().trim() === "sunflower") {
      if (currentAlertId) fetch('/api/panic/resolve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alertId: currentAlertId }) });
      showFeedback("All good ✨", "Alert cancelled. Take care!", 'success', { primary: { label: "Thanks", onClick: () => { setIsSOSActive(false); setCurrentAlertId(null); setRecordingStatus('stopped'); setFeedbackModal({ isOpen: false }); } } });
    } else {
      showFeedback("We're still here 👀", "Alert remains active. Stay safe.", 'warning', { primary: { label: "Okay", onClick: () => { setFeedbackModal({ isOpen: false }); } } });
    }
  };

  const triggerOfflineSmsDispatch = (
    coords: { lat: number; lng: number },
    msgText: string
  ) => {
    const savedContacts = listTrustedContacts();
    const smsText = buildEmergencySmsText(coords, msgText);
    const phonesCsv = savedContacts
      .map((c) => c.phone.replace(/[^\d+]/g, ''))
      .filter(Boolean)
      .join(',');

    // If running inside a native Android/Capacitor bridge with SEND_SMS permission, send silently
    if (
      typeof window !== 'undefined' &&
      window.KelelaNativeSMS &&
      phonesCsv.length > 0 &&
      window.KelelaNativeSMS.sendSms(phonesCsv, smsText)
    ) {
      setIsSOSActive(true);
      setLocationNotice(
        `Cellular SMS sent directly to ${savedContacts.map((c) => c.name).join(', ')}.`
      );
      return;
    }

    // Standard browser offline path: immediately launch the device's SMS app pre-filled (no confirmation modal)
    const smsUri = buildEmergencySmsUri(savedContacts, coords, msgText);
    window.location.href = smsUri;
    setLocationNotice(
      savedContacts.length > 0
        ? `Opened SMS to ${savedContacts.map((c) => c.name).join(', ')} with your GPS location.`
        : 'Opened SMS app with your GPS location.'
    );
  };

  const handleSendAlert = async () => {
    if (isLoading || isSOSActive) return;
    setSafetyCheckAnswered(false);
    setSafetyCheckOpen(false);
    setIsLoading(true);
    setError(null);

    let resolvedCoords: { lat: number; lng: number } = { lat: 9.03, lng: 38.74 };
    try {
      resolvedCoords = await fetchLocation();
      setLocation(resolvedCoords);
      const { lat, lng } = resolvedCoords;

      let sosEvidence = null;
      if (audioBlob) {
        try {
          const audioFile = new File([audioBlob], `sos-voice-${Date.now()}.wav`, {
            type: audioBlob.type || 'audio/wav',
          });
          sosEvidence = await stripFileMetadata(audioFile, 'sos');
        } catch {
          sosEvidence = null;
        }
      }

      // Preserve real SOS message, voice recording, and coordinates in sessionStorage
      try {
        sessionStorage.setItem(
          'alewlsh_sos_draft',
          JSON.stringify({
            message: textMessage.trim(),
            evidence: sosEvidence,
            area: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            createdAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore storage quota issues
      }

      // If offline right now, automatically dispatch cellular SMS composer + queue server sync
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        triggerOfflineSmsDispatch({ lat, lng }, textMessage.trim());
        return;
      }

      const formData = new FormData();
      formData.append('userId', 'e4838f25-4d3c-4fa7-9703-68a37b06163d');
      formData.append('latitude', lat.toString());
      formData.append('longitude', lng.toString());
      const saved = listTrustedContacts();
      if (saved.length > 0) {
        formData.append('contacts', JSON.stringify(saved));
      }
      if (textMessage.trim()) formData.append('message', textMessage.trim());
      if (audioBlob) formData.append('audio', audioBlob, `emergency-${Date.now()}.wav`);

      const response = await fetch('/api/panic', { method: 'POST', body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      if (result.recordingActive && result.alertId) { setCurrentAlertId(result.alertId); setRecordingStatus('recording'); }
      setIsSOSActive(true);
      const sentMsgText = textMessage.trim();
      setAudioBlob(null);
      setTextMessage('');
      audioChunksRef.current = [];

      const orgNames: string[] = Array.isArray(result.partnerResponders)
        ? result.partnerResponders
        : [];
      const orgPart =
        orgNames.length > 0
          ? `Urgent case ${result.emergencyCaseCode || ''} sent to verified organizations (${orgNames.join(', ')}).`
          : 'Urgent SOS alert logged.';

      const smsInfo = result.sms as
        | { mode?: 'live' | 'sandbox'; delivered?: number; attempted?: number }
        | undefined;
      let smsPart = '';
      if (saved.length === 0) {
        smsPart = ' No trusted phone saved yet — add a number below to also alert a trusted contact.';
      } else if (smsInfo?.mode === 'live' && (smsInfo?.delivered || 0) > 0) {
        smsPart = ` Live SMS delivered to ${smsInfo.delivered} trusted contact(s).`;
      } else {
        smsPart =
          ' Server SMS is in Sandbox test mode (simulator only). Tap "Send Phone SMS" to text your trusted contact via your phone SIM now.';
      }

      const smsUri = buildEmergencySmsUri(saved, { lat, lng }, sentMsgText);
      showFeedback(t('emergency_extra.feedback_sent_title'), `${orgPart}${smsPart}`, 'success', {
        primary: {
          label: t('emergency_extra.feedback_understood'),
          onClick: () => {
            setFeedbackModal({ isOpen: false });
            setTimeout(() => {
              if (!safetyCheckAnswered) setSafetyCheckOpen(true);
            }, 300);
          },
        },
        ...(saved.length > 0 && smsInfo?.mode !== 'live'
          ? {
              secondary: {
                label: t('offline_banner.send_sms'),
                onClick: () => {
                  window.location.href = smsUri;
                },
              },
            }
          : {}),
      });
    } catch {
      triggerOfflineSmsDispatch(resolvedCoords, textMessage.trim());
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareSafeLocation = async () => {
    const coords = location || (await fetchLocation());
    setLocation(coords);
    setLocationNotice(
      `Approximate safe location ready (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 relative py-8 px-4 sm:px-8">
      <motion.div className="absolute top-20 left-20 w-[500px] h-[500px] bg-purple-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, 50, 0], y: [0, -40, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute bottom-20 right-20 w-[600px] h-[600px] bg-pink-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, -50, 0], y: [0, 40, 0] }} transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 2 }} />

      <div className="max-w-7xl mx-auto flex flex-col gap-8 relative z-10">
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          
          {/* LEFT SIDE */}
          <motion.div className="space-y-5" initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            {/* Header */}
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-lg border border-white/60">
              <div className="flex items-start gap-4">
                <div className="p-4 bg-rose-100 rounded-2xl shadow-sm">
                  <FaExclamationTriangle className="w-7 h-7 text-rose-600" />
                </div>
                <div className="flex-1">
                  <h1 className="text-2xl font-black text-gray-900 leading-tight mb-2">{t('emergency.page_title')}</h1>
                  <p className="text-base text-gray-600 leading-relaxed">{t('emergency.description')}</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <motion.a href="tel:991" className="flex flex-col items-center gap-3 p-5 bg-white/80 backdrop-blur-xl rounded-3xl shadow-md border border-white/60 hover:shadow-lg transition-all" whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }}>
                <div className="p-3 bg-rose-100 rounded-2xl">
                  <FaPhone className="w-6 h-6 text-rose-600" />
                </div>
                <span className="text-base font-semibold text-gray-900">{t('emergency.call_button')} (991)</span>
              </motion.a>
              <motion.button type="button" className="flex flex-col items-center gap-3 p-5 bg-white/80 backdrop-blur-xl rounded-3xl shadow-md border border-white/60 hover:shadow-lg transition-all" whileHover={{ scale: 1.03, y: -3 }} whileTap={{ scale: 0.98 }} onClick={handleShareSafeLocation}>
                <div className="p-3 bg-purple-100 rounded-2xl">
                  <FaMapMarkerAlt className="w-6 h-6 text-purple-600" />
                </div>
                <span className="text-base font-semibold text-gray-900">{t('emergency.location_button')}</span>
              </motion.button>
            </div>
            {locationNotice && (
              <p className="text-xs font-medium text-purple-800 bg-purple-50 border border-purple-200 rounded-xl px-4 py-2">
                {locationNotice}
              </p>
            )}
            {error && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2">
                {error}
              </p>
            )}

            {/* Voice & Message */}
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-lg border border-white/60 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FaMicrophone className="text-rose-600 text-lg" />
                  <span className="font-bold text-gray-900 text-base">{t('emergency.voice_title')}</span>
                </div>
                <motion.button onClick={isRecording ? stopRecording : startRecording} disabled={isLoading || isSOSActive} className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-2 ${isRecording ? 'bg-rose-600 text-white' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`} whileTap={{ scale: 0.95 }}>
                  {isRecording ? <><div className="w-2 h-2 bg-white rounded-full animate-pulse" /><FaStop className="w-4 h-4" />{t('emergency.stop_recording')}</> : <><FaMicrophone className="w-4 h-4 text-rose-600" />{t('emergency.record_button')}</>}
                </motion.button>
              </div>

              {audioBlob && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                  <audio controls className="w-full"><source src={URL.createObjectURL(audioBlob)} type="audio/wav" /></audio>
                  <button onClick={() => setAudioBlob(null)} className="text-rose-500 hover:text-rose-700 font-bold text-xl">✕</button>
                </motion.div>
              )}

              <textarea value={textMessage} onChange={(e) => setTextMessage(e.target.value)} placeholder={t('emergency.message_placeholder')} disabled={isLoading || isSOSActive} className="w-full p-4 bg-gray-50 border-2 border-gray-200 rounded-2xl text-gray-900 text-base placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none disabled:opacity-50 min-h-[100px]" maxLength={280} />

              {(textMessage.trim() || audioBlob) && !isSOSActive && (
                <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onClick={handleSendAlert} disabled={isLoading} className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold text-base flex items-center justify-center gap-3 shadow-lg shadow-purple-500/30 disabled:opacity-50 transition-all hover:scale-[1.02]" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  {isLoading ? <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>{t('emergency.sending')}</span></> : <><FaPaperPlane className="w-5 h-5" /><span>{t('emergency.send_with_details')}</span></>}
                </motion.button>
              )}

              {recordingStatus === 'recording' && (
                <div className="flex items-center justify-center gap-2 text-rose-700 text-sm font-semibold p-3 bg-rose-50 rounded-2xl border border-rose-200">
                  <motion.div className="w-2.5 h-2.5 bg-rose-500 rounded-full" animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1, repeat: Infinity }} />
                  {t('emergency.recording_progress')}
                </div>
              )}
            </div>

            {/* Trusted Contacts for Offline Auto-SMS */}
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-5 shadow-md border border-white/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    {t('emergency_extra.sms_contacts_title')} ({trustedContacts.length})
                  </h2>
                  <p className="text-xs text-gray-600">
                    {t('emergency_extra.sms_contacts_empty')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowContactsBox((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold shrink-0"
                >
                  {showContactsBox ? t('emergency_extra.sms_contacts_hide') : t('emergency_extra.sms_contacts_manage')}
                </button>
              </div>

              {showContactsBox && (
                <div className="space-y-3 pt-2 border-t border-purple-100">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!contactNameDraft.trim() || !contactPhoneDraft.trim()) return;
                      const updated = saveTrustedContact({
                        name: contactNameDraft,
                        phone: contactPhoneDraft,
                      });
                      setTrustedContacts(updated);
                      if (navigator.onLine) {
                        fetch('/api/contacts/add', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            userId: 'e4838f25-4d3c-4fa7-9703-68a37b06163d',
                            name: contactNameDraft.trim(),
                            phone: contactPhoneDraft.trim(),
                          }),
                        }).catch(() => {});
                      }
                      setContactNameDraft('');
                      setContactPhoneDraft('');
                    }}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      type="text"
                      value={contactNameDraft}
                      onChange={(e) => setContactNameDraft(e.target.value)}
                      placeholder={t('emergency_extra.sms_contacts_name_ph')}
                      className="flex-1 min-w-[120px] px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                    />
                    <input
                      type="tel"
                      value={contactPhoneDraft}
                      onChange={(e) => setContactPhoneDraft(e.target.value)}
                      placeholder={t('emergency_extra.sms_contacts_phone_ph')}
                      className="flex-1 min-w-[130px] px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold"
                    >
                      {t('emergency_extra.sms_contacts_save')}
                    </button>
                  </form>

                  {trustedContacts.length > 0 && (
                    <div className="space-y-1.5">
                      {trustedContacts.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-purple-50 text-xs"
                        >
                          <span className="font-semibold text-gray-900">
                            {c.name} · <span className="font-mono">{c.phone}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setTrustedContacts(removeTrustedContact(c.id))
                            }
                            className="text-rose-600 font-bold hover:underline"
                          >
                            {t('emergency_extra.sms_contacts_remove')}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>

          {/* RIGHT SIDE */}
          <motion.div className="flex flex-col items-center justify-center" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, delay: 0.3 }}>
            <motion.div className="mb-10 text-center" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight mb-3">
                <span className="bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">{t('emergency.sos_prompt_1')}</span>
                <br />
                <span className="text-gray-900 text-4xl sm:text-5xl lg:text-6xl">{t('emergency.sos_prompt_2')}</span>
              </h1>
            </motion.div>

            <motion.div className="relative mb-8">
              <motion.button onClick={handleSendAlert} disabled={isLoading || isSOSActive} whileHover={{ scale: isLoading || isSOSActive ? 1 : 1.05 }} whileTap={{ scale: isLoading || isSOSActive ? 1 : 0.95 }} className={`relative w-72 h-72 md:w-80 md:h-80 lg:w-96 lg:h-96 rounded-full shadow-2xl flex items-center justify-center transition-all ${isLoading || isSOSActive ? 'cursor-not-allowed' : 'cursor-pointer'} ${isSOSActive ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-emerald-500/40' : isLoading ? 'bg-gradient-to-br from-gray-400 to-gray-600' : 'bg-gradient-to-br from-rose-500 to-rose-700 shadow-rose-500/40 hover:shadow-rose-500/60'}`}>
                {!isSOSActive && !isLoading && (
                  <>
                    <motion.div className="absolute inset-0 rounded-full border-4 border-rose-400/60" animate={{ scale: [1, 1.3, 1], opacity: [0.8, 0, 0.8] }} transition={{ duration: 2, repeat: Infinity }} />
                    <motion.div className="absolute inset-0 rounded-full border-4 border-rose-300/40" animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }} transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }} />
                  </>
                )}
                {isSOSActive && <motion.div className="absolute inset-0 rounded-full border-4 border-emerald-400/60" animate={{ scale: [1, 1.3, 1], opacity: [0.8, 0, 0.8] }} transition={{ duration: 2, repeat: Infinity }} />}
                {isLoading && <div className="absolute inset-0 bg-black/10 flex items-center justify-center rounded-full"><div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin" /></div>}
                
                <div className="text-center z-10 flex flex-col items-center text-white px-8">
                  {isSOSActive ? (<><FaCheck className="w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 mb-3 drop-shadow-md" /><span className="font-black text-xl md:text-2xl lg:text-3xl">{t('emergency.alert_sent')}</span></>) : isLoading ? (<span className="font-black text-lg md:text-xl lg:text-2xl">{t('emergency.sending_status')}</span>) : (<><FaExclamationTriangle className="w-20 h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 mb-3 drop-shadow-md" /><span className="font-black text-3xl md:text-4xl lg:text-5xl">{t('emergency.sos_button')}</span></>)}
                </div>
              </motion.button>
            </motion.div>

            <div className="flex flex-col items-center gap-4">
              {location && !isSOSActive && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/80 backdrop-blur-sm rounded-full shadow-md border border-emerald-200 text-emerald-700 font-semibold text-base">
                  <FaMapMarkerAlt className="w-4 h-4" />
                  <span>{t('emergency.location_status')} {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                </motion.div>
              )}
              <motion.p className="text-base text-gray-600 text-center font-medium bg-white/60 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white shadow-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                {isSOSActive ? (recordingStatus === 'recording' && !safetyCheckOpen ? "🚨 Help is on the way 💜" : safetyCheckAnswered ? "✅ All set 💜" : "✅ Alert sent 💜") : t('emergency.sos_instruction_alt')}
              </motion.p>
            </div>
          </motion.div>
        </div>
      </div>

      <FeedbackModal {...feedbackModal} onClose={() => setFeedbackModal({ isOpen: false })} />
      <SafetyCheckModal isOpen={safetyCheckOpen} question="Are you safe right now? Reply 'sunflower' if this alert was accidental." onAnswer={handleSafetyCheckAnswer} timeLeft={safetyCheckTime} />
    </div>
  );
}