'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaMapMarkerAlt, FaMicrophone, FaComment, FaCheck, FaClock, FaExclamationTriangle, FaPlay, FaPause, FaTimes, FaHeart, FaShieldAlt, FaUsers } from 'react-icons/fa';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

interface ActiveAlert {
  id: string;
  userId: string;
  nickname: string;
  latitude: number;
  longitude: number;
  message: string | null;
  hasAudio: boolean;
  audioUrl: string | null;
  status: string;
  createdAt: string;
  recordingActive: boolean;
}

interface AcceptModalProps {
  isOpen: boolean;
  nickname: string;
  onClose: () => void;
  onConfirm: () => void;
}

const AcceptModal = ({ isOpen, nickname, onClose, onConfirm }: AcceptModalProps) => {
  const { t } = useLanguage();
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-[100]"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] w-full max-w-md mx-4"
          >
            <div className="relative bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/60 overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500" />
              
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg">
                    <FaHeart className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-gray-900 leading-tight">{t('women_for_women.modal_title')} 💜</h3>
                    <p className="text-sm text-gray-600 mt-1">{t('women_for_women.modal_ready')} {nickname}?</p>
                  </div>
                </div>
                <button 
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-xl"
                >
                  <FaTimes className="w-5 h-5" />
                </button>
              </div>
              
              <p className="text-gray-700 text-base leading-relaxed mb-6">
                {t('women_for_women.modal_body_pre')} <span className="font-semibold text-gray-900">{nickname}</span> {t('women_for_women.modal_body_post')}
              </p>
              
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 mb-6">
                <div className="flex items-start gap-3">
                  <FaShieldAlt className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-800">
                    <span className="font-semibold">{t('women_for_women.modal_safety_label')}</span> {t('women_for_women.modal_safety_text')}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-5 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-2xl font-semibold transition-all hover:scale-105"
                >
                  {t('women_for_women.modal_later')}
                </button>
                <button
                  onClick={onConfirm}
                  className="flex-1 px-5 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-2xl font-bold transition-all shadow-lg shadow-emerald-500/30 hover:scale-105 hover:shadow-xl flex items-center justify-center gap-2"
                >
                  <FaCheck className="w-4 h-4" />
                  {t('women_for_women.modal_confirm')}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

interface AudioPlayerProps {
  audioUrl: string;
  nickname: string;
}

const AudioPlayer = ({ audioUrl, nickname }: AudioPlayerProps) => {
  const { t } = useLanguage();
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const togglePlay = async () => {
    if (!audioRef.current) return;
    
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
        setError(null);
      }
    } catch (err) {
      console.error('Audio playback error:', err);
        setError(t('women_for_women.tap_play_err'));
        setIsPlaying(false);
      }
  };

  const handleEnded = () => setIsPlaying(false);
  const handleError = () => { setError(t('women_for_women.unable_play_err')); setIsPlaying(false); };

  return (
    <div className="mt-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border-2 border-purple-200/50">
      <div className="flex items-center gap-3">
        <motion.button
          onClick={togglePlay}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-lg ${
            isPlaying 
              ? 'bg-gradient-to-br from-rose-500 to-pink-600 shadow-rose-500/30' 
              : 'bg-gradient-to-br from-purple-500 to-indigo-600 shadow-purple-500/30'
          }`}
          aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
        >
          {isPlaying ? (
            <FaPause className="w-5 h-5 text-white" />
          ) : (
            <FaPlay className="w-5 h-5 text-white ml-0.5" />
          )}
        </motion.button>
        
        <div className="flex-1 min-w-0">
          <p className="text-gray-900 text-sm font-semibold truncate">
            {t('women_for_women.voice_note_from')} {nickname}
          </p>
          {error ? (
            <p className="text-rose-600 text-xs mt-0.5">{error}</p>
          ) : (
            <p className="text-gray-600 text-xs mt-0.5">{t('women_for_women.tap_listen')}</p>
          )}
        </div>
        
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={handleEnded}
          onError={handleError}
          className="hidden"
          preload="metadata"
        />
      </div>
      
      <div className="mt-3 flex items-center gap-0.5 h-8">
        {[...Array(24)].map((_, i) => (
          <motion.div
            key={i}
            className="w-1 bg-gradient-to-t from-purple-400 to-pink-400 rounded-full"
            animate={{
              height: isPlaying ? [8, 24, 12, 20, 8] : 6,
              opacity: isPlaying ? [0.6, 1, 0.8, 1, 0.6] : 0.4
            }}
            transition={{
              duration: 0.6,
              repeat: isPlaying ? Infinity : 0,
              delay: i * 0.04
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default function ActiveAlertsPage() {
  const { t } = useLanguage();
  const [alerts, setAlerts] = useState<ActiveAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  
  const [acceptModal, setAcceptModal] = useState<{
    isOpen: boolean;
    alertId: string | null;
    nickname: string;
  }>({ isOpen: false, alertId: null, nickname: '' });

  const HELPER_ID = 'e4838f25-4d3c-4fa7-9703-68a37b06163d';

  useEffect(() => {
    fetchActiveAlerts();
    const interval = setInterval(fetchActiveAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchActiveAlerts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/panic/active');
      const data = await response.json();
      
      if (response.ok) {
        setAlerts(data.alerts || []);
        setError(null);
      } else {
        setError(data.error || 'Failed to fetch alerts');
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptClick = (alertId: string, nickname: string) => {
    setAcceptModal({ isOpen: true, alertId, nickname });
  };

  const handleConfirmAccept = async () => {
    if (!acceptModal.alertId) return;
    
    try {
      setAcceptingId(acceptModal.alertId);
      
      const response = await fetch('/api/panic/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ panicId: acceptModal.alertId, helperId: HELPER_ID })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setAlerts(prev => prev.filter(alert => alert.id !== acceptModal.alertId));
      } else {
        throw new Error(result.error || 'Failed to accept alert');
      }
    } catch (err) {
      console.error('Accept error:', err);
      setError('Network error. Please try again.');
    } finally {
      setAcceptingId(null);
      setAcceptModal({ isOpen: false, alertId: null, nickname: '' });
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return t('women_for_women.just_now');
    if (diffMins < 60) return `${diffMins}${t('women_for_women.m_ago')}`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}${t('women_for_women.h_ago')}`;
    return `${Math.floor(diffHours / 24)}${t('women_for_women.d_ago')}`;
  };

  if (loading && alerts.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 flex items-center justify-center relative overflow-hidden">
        <motion.div className="absolute top-20 left-20 w-96 h-96 bg-purple-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, 40, 0], y: [0, -30, 0] }} transition={{ duration: 12, repeat: Infinity }} />
        <motion.div className="absolute bottom-20 right-20 w-[500px] h-[500px] bg-pink-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, -40, 0], y: [0, 30, 0] }} transition={{ duration: 15, repeat: Infinity, delay: 2 }} />
        
        <div className="text-center relative z-10">
          <div className="w-20 h-20 mx-auto mb-6 relative">
            <div className="absolute inset-0 border-4 border-purple-200 rounded-full" />
            <div className="absolute inset-0 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-xl font-semibold text-gray-900">{t('women_for_women.loading_title')}</p>
          <p className="text-gray-600 mt-2">{t('women_for_women.loading_subtitle')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 pt-14 pb-12 px-4 md:px-8 relative overflow-hidden">
      {/* Background Floating Blobs */}
      <motion.div className="absolute top-20 left-10 w-[500px] h-[500px] bg-purple-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, 50, 0], y: [0, -40, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute bottom-20 right-10 w-[600px] h-[600px] bg-pink-300/20 rounded-full blur-3xl pointer-events-none" animate={{ x: [0, -50, 0], y: [0, 40, 0] }} transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 2 }} />

      <div className="max-w-5xl mx-auto relative z-10">
        
        {/* Header */}
        <motion.div 
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black leading-tight mb-4">
            <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
              {t('women_for_women.title')}
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-700 font-medium">
            {alerts.length === 1
              ? t('women_for_women.subtitle_one')
              : `${alerts.length} ${t('women_for_women.subtitle_many')}`}
          </p>
        </motion.div>

        {/* Error State */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mb-8 p-5 bg-rose-50 backdrop-blur-xl rounded-2xl flex items-center gap-3 border-2 border-rose-200 shadow-md"
            >
              <FaExclamationTriangle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span className="text-rose-700 font-medium flex-1">{error}</span>
              <button 
                onClick={fetchActiveAlerts}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold text-sm transition-all hover:scale-105"
              >
                {t('women_for_women.retry')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Alerts List */}
        <div className="space-y-5">
          <AnimatePresence>
            {alerts.map((alert, index) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-xl border border-white/60 hover:shadow-2xl transition-all hover:border-purple-300/50"
              >
                {/* Alert Header */}
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-rose-100 rounded-2xl shadow-sm">
                      <FaExclamationTriangle className="w-6 h-6 text-rose-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900 mb-1">
                        {alert.nickname}
                      </h3>
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                          <FaClock className="w-3.5 h-3.5" />
                          <span>{formatTimeAgo(alert.createdAt)}</span>
                        </div>
                        {alert.recordingActive && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-rose-100 text-rose-700 px-2.5 py-1 rounded-full border border-rose-200">
                            <motion.div 
                              className="w-1.5 h-1.5 bg-rose-500 rounded-full"
                              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                              transition={{ duration: 1, repeat: Infinity }}
                            />
                            Recording
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Badges */}
                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {alert.hasAudio && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-purple-100 px-3 py-1.5 rounded-full border border-purple-200">
                        <FaMicrophone className="w-3 h-3" />
                        {t('women_for_women.audio_badge')}
                      </span>
                    )}
                    {alert.message && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-100 px-3 py-1.5 rounded-full border border-blue-200">
                        <FaComment className="w-3 h-3" />
                        {t('women_for_women.message_badge')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Message Preview */}
                {alert.message && (
                  <div className="mb-5 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <p className="text-gray-700 text-base leading-relaxed">
                      &quot;{alert.message}&quot;
                    </p>
                  </div>
                )}

                {/* Audio Player */}
                {alert.hasAudio && alert.audioUrl && (
                  <AudioPlayer audioUrl={alert.audioUrl} nickname={alert.nickname} />
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mt-6 pt-6 border-t border-gray-200">
                  <Link
                    href={`https://maps.google.com/?q=${alert.latitude},${alert.longitude}`}
                    target="_blank"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-purple-600 hover:text-purple-700 transition-colors group"
                  >
                    <div className="p-2 bg-purple-100 rounded-xl group-hover:bg-purple-200 transition-colors">
                      <FaMapMarkerAlt className="w-4 h-4" />
                    </div>
                    {t('women_for_women.view_location')}
                  </Link>

                  <motion.button
                    onClick={() => handleAcceptClick(alert.id, alert.nickname)}
                    disabled={acceptingId === alert.id}
                    className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105"
                    whileHover={{ scale: acceptingId === alert.id ? 1 : 1.02 }}
                    whileTap={{ scale: acceptingId === alert.id ? 1 : 0.98 }}
                  >
                    {acceptingId === alert.id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        {t('women_for_women.accepting')}
                      </>
                    ) : (
                      <>
                        <FaCheck className="w-4 h-4" />
                        {t('women_for_women.accept_alert')}
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {alerts.length === 0 && !loading && !error && (
          <motion.div 
            className="text-center py-16"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/30">
              <FaCheck className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-3">{t('women_for_women.all_clear_title')} ✨</h3>
            <p className="text-gray-600 text-lg mb-2">{t('women_for_women.all_clear_desc')}</p>
            <p className="text-gray-500 text-sm max-w-md mx-auto">{t('women_for_women.all_clear_hint')}</p>
          </motion.div>
        )}

        {/* Refresh Button */}
        <div className="text-center mt-10">
          <motion.button
            onClick={fetchActiveAlerts}
            className="px-6 py-3 bg-white/80 backdrop-blur-sm hover:bg-white text-gray-900 rounded-2xl font-semibold transition-all border border-white/60 shadow-md hover:shadow-lg hover:scale-105"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            🔄 {t('women_for_women.refresh_btn')}
          </motion.button>
        </div>

        <AcceptModal
          isOpen={acceptModal.isOpen}
          nickname={acceptModal.nickname}
          onClose={() => setAcceptModal({ isOpen: false, alertId: null, nickname: '' })}
          onConfirm={handleConfirmAccept}
        />
      </div>
    </div>
  );
}