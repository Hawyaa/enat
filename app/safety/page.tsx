"use client";

import dynamic from 'next/dynamic';
import { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaShieldAlt, 
  FaExclamationTriangle, 
  FaRoute, 
  FaMapMarkerAlt, 
  FaRedo, 
  FaTimes, 
  FaPaperPlane, 
  FaLightbulb 
} from 'react-icons/fa';
import { RiWomenLine } from 'react-icons/ri';
import { useUserStore } from '@/utils/userStore';
import { getSafeRoute } from '@/services/routing';
import { useLanguage } from '@/contexts/LanguageContext';

// ✅ Dynamically import the map with SSR disabled
const SafePathMap = dynamic(() => import('../components/SafePathMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] md:h-[600px] rounded-2xl bg-gray-800/50 flex items-center justify-center text-white">
      <div className="flex items-center gap-3">
        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
        Loading Map...
      </div>
    </div>
  ),
});

// === Types ===
interface RiskData { 
  risk: number; 
  color: 'green' | 'orange' | 'red'; 
  nearestZone?: string; 
  aiMultiplier?: number; 
  aiReason?: string; 
  aiConfidence?: number; 
  aiSafetyTip?: string; 
}
interface HeatmapPoint { lat: number; lng: number; risk: number }
interface PathPoint { lat: number; lng: number; label?: string; risk?: RiskData }
interface KnownZone { pos: [number, number]; name: string; risk: number; type: 'safe' | 'caution' | 'danger' }

// === Helper Functions ===
const getRiskColor = (risk: number): string => risk >= 4 ? 'bg-red-500' : risk >= 2 ? 'bg-orange-500' : 'bg-green-500';
const getRiskTextColor = (risk: number): string => risk >= 4 ? 'text-red-400' : risk >= 2 ? 'text-orange-400' : 'text-green-400';

// === Safety Bot Component ===
function SafetyBot({ location, isPremium }: { location?: { lat: number; lng: number }; isPremium: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ sender: 'user' | 'bot'; text: string }[]>([
    { sender: 'bot', text: 'Hi! I am Safety Sister. Ask me anything about your safety or local route recommendations.' }
  ]);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { sender: 'user', text: input }]);
    setInput('');
    setTimeout(() => {
      setMessages(prev => [
        ...prev,
        { sender: 'bot', text: 'Stay aware of your surroundings and stick to well-lit main streets when travelling at night.' }
      ]);
    }, 800);
  };

  if (!isPremium) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-80 md:w-96 bg-gray-900 border border-white/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 bg-purple-600 flex justify-between items-center text-white font-bold">
              <span className="flex items-center gap-2"><RiWomenLine /> Safety Sister</span>
              <button onClick={() => setIsOpen(false)} className="hover:opacity-75"><FaTimes /></button>
            </div>
            <div className="p-4 h-64 overflow-y-auto space-y-3 text-sm text-gray-200">
              {messages.map((m, idx) => (
                <div key={idx} className={`p-3 rounded-xl max-w-[85%] ${m.sender === 'user' ? 'bg-purple-600 ml-auto text-white' : 'bg-gray-800 text-gray-200'}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <div className="p-3 bg-gray-800 border-t border-white/10 flex gap-2">
              <input 
                type="text" 
                value={input} 
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask Safety Sister..." 
                className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
              />
              <button onClick={handleSend} className="bg-purple-600 hover:bg-purple-500 text-white p-2.5 rounded-xl transition-colors">
                <FaPaperPlane className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="bg-purple-600 hover:bg-purple-500 text-white p-4 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105"
      >
        <RiWomenLine className="w-6 h-6" />
      </button>
    </div>
  );
}

// === Main Page Component ===
export default function SafePathPage() {
  const { t } = useLanguage();
  const { user } = useUserStore();
  const [heatmapData, setHeatmapData] = useState<HeatmapPoint[]>([]);
  const [riskData, setRiskData] = useState<RiskData | null>(null);
  const [startPoint, setStartPoint] = useState<PathPoint | null>(null);
  const [endPoint, setEndPoint] = useState<PathPoint | null>(null);
  const [safePath, setSafePath] = useState<PathPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pathLoading, setPathLoading] = useState<boolean>(false);
  const [selectionMode, setSelectionMode] = useState<'start' | 'end' | null>(null);
  const [startRisk, setStartRisk] = useState<RiskData | null>(null);
  const [endRisk, setEndRisk] = useState<RiskData | null>(null);

  const knownZones: KnownZone[] = [
    { pos: [9.017, 38.825], name: 'Megenagna', risk: 4, type: 'danger' },
    { pos: [9.032, 38.746], name: 'Piassa', risk: 3, type: 'caution' },
    { pos: [8.997, 38.794], name: 'Bole', risk: 2, type: 'safe' },
    { pos: [9.027, 38.752], name: 'Mexico', risk: 5, type: 'danger' },
    { pos: [9.005, 38.763], name: 'Kazanchis', risk: 1, type: 'safe' },
  ];

  useEffect(() => {
    const fetchHeatmap = async () => {
      try {
        const res = await fetch('/api/safety/heat-map');
        const data: { heatmap?: HeatmapPoint[] } = await res.json();
        if (data.heatmap) setHeatmapData(data.heatmap);
      } catch (err) { 
        console.error('Heatmap fetch failed:', err); 
      }
    };
    fetchHeatmap();
  }, []);

  const checkRisk = useCallback(async (lat: number, lng: number, type: 'start' | 'end') => {
    setLoading(true);
    try {
      const res = await fetch(`/api/safety/risk-score?lat=${lat}&lng=${lng}&premium=${user?.isPremium}`);
      const data: RiskData = await res.json();
      if (type === 'start') setStartRisk(data); else setEndRisk(data);
      setRiskData(data);
    } catch (err) { 
      console.error('Risk check failed:', err); 
    } finally { 
      setLoading(false); 
    }
  }, [user?.isPremium]);

  if (!user?.isPremium) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="text-center max-w-md p-6">
          <FaShieldAlt className="w-16 h-16 mx-auto mb-4 text-yellow-400" />
          <h1 className="text-2xl font-bold mb-2">{t('safety_page.premium_title')}</h1>
          <p className="mb-4 text-gray-300">{t('safety_page.premium_desc')}</p>
          <button className="bg-yellow-500 hover:bg-yellow-400 text-black px-6 py-3 rounded-xl font-semibold transition-colors">{t('safety_page.upgrade_btn')}</button>
        </div>
      </div>
    );
  }

  const handleLocationSelect = (lat: number, lng: number, type: 'start' | 'end') => {
    if (type === 'start') { 
      setStartPoint({ lat, lng, label: 'Start' }); 
      checkRisk(lat, lng, 'start'); 
    } else { 
      setEndPoint({ lat, lng, label: 'Destination' }); 
      checkRisk(lat, lng, 'end'); 
    }
    setSelectionMode(null);
  };

  const calculateSafePath = async () => {
    if (!startPoint || !endPoint) return;
    setPathLoading(true);
    try {
      const route = await getSafeRoute([startPoint.lat, startPoint.lng], [endPoint.lat, endPoint.lng], heatmapData, true);
      const enrichedPath: PathPoint[] = await Promise.all(route.map(async (point) => {
        try {
          const res = await fetch(`/api/safety/risk-score?lat=${point.lat}&lng=${point.lng}&premium=${user?.isPremium}`);
          return { lat: point.lat, lng: point.lng, risk: await res.json() };
        } catch { 
          return { lat: point.lat, lng: point.lng }; 
        }
      }));
      setSafePath(enrichedPath);
    } catch (err) {
      console.error('Path calculation failed:', err);
      const fallback: PathPoint[] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        fallback.push({ lat: startPoint.lat + (endPoint.lat - startPoint.lat) * t, lng: startPoint.lng + (endPoint.lng - startPoint.lng) * t });
      }
      setSafePath(fallback);
    } finally { 
      setPathLoading(false); 
    }
  };

  const resetPath = () => { 
    setStartPoint(null); 
    setEndPoint(null); 
    setSafePath([]); 
    setRiskData(null); 
    setStartRisk(null); 
    setEndRisk(null); 
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-red-900 pt-20 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.div 
          className="text-center mb-8 md:mb-12" 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black bg-gradient-to-r from-purple-400 via-fuchsia-500 to-indigo-600 bg-clip-text text-transparent mb-4 drop-shadow-2xl">
            {t('safety_page.title')}
          </h1>
          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto">
            {t('safety_page.subtitle')}
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* LEFT: Controls & Status */}
          <motion.section 
            className="lg:col-span-1 bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/20 space-y-6" 
            initial={{ opacity: 0, x: -30 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FaRoute className="text-purple-400" /> {t('safety_page.controls_title')}
            </h2>

            <div className="space-y-3">
              <button
                onClick={() => setSelectionMode('start')}
                className={`w-full py-3 px-4 rounded-xl font-semibold flex items-center justify-between transition-colors ${
                  selectionMode === 'start' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
                }`}
              >
                <span className="flex items-center gap-2"><FaMapMarkerAlt className="text-green-400" /> {t('safety_page.set_start')}</span>
                {startPoint && <span className="text-xs text-green-400 font-mono">{t('safety_page.point_set')}</span>}
              </button>

              <button
                onClick={() => setSelectionMode('end')}
                className={`w-full py-3 px-4 rounded-xl font-semibold flex items-center justify-between transition-colors ${
                  selectionMode === 'end' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-200 hover:bg-gray-700'
                }`}
              >
                <span className="flex items-center gap-2"><FaMapMarkerAlt className="text-red-400" /> {t('safety_page.set_end')}</span>
                {endPoint && <span className="text-xs text-red-400 font-mono">{t('safety_page.point_set')}</span>}
              </button>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={calculateSafePath}
                disabled={!startPoint || !endPoint || pathLoading}
                className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                {pathLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FaRoute />}
                {t('safety_page.calculate')}
              </button>

              <button
                onClick={resetPath}
                className="bg-gray-800 hover:bg-gray-700 text-gray-300 p-3 rounded-xl transition-colors"
                title={t('safety_page.reset_title')}
              >
                <FaRedo />
              </button>
            </div>

            {riskData && (
              <div className="p-4 bg-gray-900/60 rounded-2xl border border-white/10 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t('safety_page.risk_label')}</span>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold text-white ${getRiskColor(riskData.risk)}`}>
                    {t('safety_page.score_label')} {riskData.risk}/5
                  </span>
                </div>
                {riskData.aiReason && (
                  <p className="text-xs text-gray-300 flex items-start gap-1.5 pt-1">
                    <FaLightbulb className="text-yellow-400 shrink-0 mt-0.5" />
                    {riskData.aiReason}
                  </p>
                )}
              </div>
            )}
          </motion.section>

          {/* RIGHT: Map Container */}
          <motion.section 
            className="lg:col-span-2 bg-white/5 backdrop-blur-xl rounded-3xl p-4 border border-white/20 overflow-hidden" 
            initial={{ opacity: 0, x: 30 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: 0.3 }}
          >
            <SafePathMap 
              startPoint={startPoint}
              endPoint={endPoint}
              safePath={safePath}
              heatmapData={heatmapData}
              selectionMode={selectionMode}
              onLocationSelect={handleLocationSelect}
              startRisk={startRisk}
              endRisk={endRisk}
              knownZones={knownZones}
            />
            
            {safePath.length > 1 && (
              <motion.div 
                className="mt-4 p-4 bg-green-500/10 border border-green-500/30 rounded-2xl text-white" 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center gap-3 mb-1">
                  <FaShieldAlt className="text-green-400" />
                  <h4 className="font-bold">{t('safety_page.route_found')}</h4>
                </div>
                <p className="text-sm text-gray-300">
                  {t('safety_page.route_found_desc')} {safePath.length}
                </p>
              </motion.div>
            )}
          </motion.section>
        </div>

        <SafetyBot 
          location={startPoint || endPoint ? { lat: (startPoint?.lat || endPoint?.lat)!, lng: (startPoint?.lng || endPoint?.lng)! } : undefined} 
          isPremium={user?.isPremium || false} 
        />
      </div>
    </div>
  );
}