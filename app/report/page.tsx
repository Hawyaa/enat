'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  FaEyeSlash,
  FaMicrophone,
  FaStop,
  FaFileUpload,
  FaPaperclip,
  FaArrowRight,
  FaCheck,
  FaClock,
  FaShieldAlt,
} from 'react-icons/fa';
import {
  CaseEvidence,
  IncidentTimeframe,
  SupportCase,
  SupportRole,
  VerifiedOrganization,
} from '@/lib/caseTypes';
import { stripFileMetadata } from '@/utils/stripMetadata';
import { queueOfflineReport } from '@/lib/offlineSupport';
import { useLanguage } from '@/contexts/LanguageContext';

type DoorId = 'story' | 'proof';

function ReportPageContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const fromSos = searchParams.get('from') === 'sos';

  const [activeDoor, setActiveDoor] = useState<DoorId>('story');
  const [story, setStory] = useState('');
  const [area, setArea] = useState('');
  const [detectingArea, setDetectingArea] = useState(false);
  const [timeframe, setTimeframe] = useState<IncidentTimeframe>('within_24h');
  const [evidence, setEvidence] = useState<CaseEvidence[]>([]);
  const [sosBannerVisible, setSosBannerVisible] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isOrganizing, setIsOrganizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [offlineQueuedNotice, setOfflineQueuedNotice] = useState<string | null>(null);
  const [createdCase, setCreatedCase] = useState<SupportCase | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [verifiedOrgs, setVerifiedOrgs] = useState<VerifiedOrganization[]>([]);

  useEffect(() => {
    fetch('/api/organizations')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.organizations)) {
          setVerifiedOrgs(
            data.organizations.filter((o: VerifiedOrganization) => o.verified)
          );
        }
      })
      .catch(() => {});

    if (fromSos) {
      try {
        const rawSos = sessionStorage.getItem('alewlsh_sos_draft');
        if (rawSos) {
          const parsed = JSON.parse(rawSos) as {
            message?: string;
            evidence?: CaseEvidence | null;
            area?: string;
          };
          if (parsed.message) setStory(parsed.message);
          if (parsed.area) setArea(parsed.area);
          if (parsed.evidence) {
            setEvidence((prev) => [...prev, parsed.evidence as CaseEvidence]);
          }
          setSosBannerVisible(true);
        }
      } catch {
        // ignore
      }
    }
  }, [fromSos]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    const cleaned: CaseEvidence[] = [];
    for (const file of Array.from(files)) {
      try {
        cleaned.push(await stripFileMetadata(file, 'report'));
      } catch {
        setErrorMsg(`Could not process ${file.name}.`);
      }
    }
    if (cleaned.length > 0) setEvidence((prev) => [...prev, ...cleaned]);
  };

  const startVoiceRecording = async () => {
    try {
      setErrorMsg(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, {
          type: 'audio/webm',
        });
        try {
          const ev = await stripFileMetadata(file, 'report');
          setEvidence((prev) => [...prev, ev]);
        } catch {
          // ignore
        }

        setIsTranscribing(true);
        try {
          const form = new FormData();
          form.append('audio', file);
          const res = await fetch('/api/cases/transcribe', {
            method: 'POST',
            body: form,
          });
          const data = await res.json();
          if (data.transcript) {
            setStory((prev) =>
              prev.trim() ? `${prev.trim()}\n${data.transcript}` : data.transcript
            );
          }
        } catch {
          // audio saved as proof
        } finally {
          setIsTranscribing(false);
        }
      };
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMsg('Please allow microphone access to record.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleDetectArea = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Location detection is not supported by this browser.');
      return;
    }
    setDetectingArea(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const geo = await res.json();
          const addr = geo?.address || {};
          const parts = [
            addr.suburb || addr.neighbourhood || addr.city_district,
            addr.city || addr.town || addr.state,
          ].filter(Boolean);
          setArea(
            parts.length > 0
              ? parts.join(', ')
              : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
          );
        } catch {
          setArea(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        } finally {
          setDetectingArea(false);
        }
      },
      () => {
        setDetectingArea(false);
        setErrorMsg('Could not access location permission. You can type your area manually.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleOrganizeCase = async () => {
    if (!story.trim()) {
      setErrorMsg(t('report.err_empty'));
      return;
    }
    setErrorMsg(null);
    setOfflineQueuedNotice(null);
    setIsOrganizing(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        queueOfflineReport({ story, area, timeframe, evidence });
        setOfflineQueuedNotice(t('report.offline_queued'));
        return;
      }

      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story, area, timeframe, evidence }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('report.err_failed'));
      setCreatedCase(data.case);
      setTimeout(() => {
        document
          .getElementById('case-code-card')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch {
      queueOfflineReport({ story, area, timeframe, evidence });
      setOfflineQueuedNotice(t('report.offline_queued'));
    } finally {
      setIsOrganizing(false);
    }
  };

  const handleCopyCode = () => {
    if (!createdCase) return;
    navigator.clipboard?.writeText(createdCase.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const matchedOrgs = createdCase
    ? verifiedOrgs.filter((o) => createdCase.ai.recommendedOrgIds.includes(o.id))
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-10 px-4 sm:px-6">
      <main className="max-w-4xl mx-auto flex flex-col gap-6">
        {/* Simple Header */}
        <div className="flex flex-col gap-2">
          <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            <FaEyeSlash className="w-3.5 h-3.5" />
            <span>{t('report.badge')}</span>
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-gray-900">
            {t('report.title')}
          </h1>
        </div>

        {sosBannerVisible && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
            {t('report.sos_loaded')}
          </div>
        )}

        {/* Two Simple Doors */}
        <section aria-label="Choose how to start" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setActiveDoor('story')}
            className={`text-left bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4 transition-all ${
              activeDoor === 'story'
                ? 'border-2 border-purple-700'
                : 'border border-purple-200 hover:border-purple-400'
            }`}
          >
            <span className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <FaMicrophone className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900">{t('report.door_story_title')}</h2>
              <p className="text-xs text-gray-600">{t('report.door_story_desc')}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveDoor('proof');
              fileInputRef.current?.click();
            }}
            className={`text-left bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4 transition-all ${
              activeDoor === 'proof'
                ? 'border-2 border-purple-700'
                : 'border border-purple-200 hover:border-purple-400'
            }`}
          >
            <span className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FaFileUpload className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900">{t('report.door_proof_title')}</h2>
              <p className="text-xs text-gray-600">{t('report.door_proof_desc')}</p>
            </div>
          </button>
        </section>

        {/* Focused Input Card */}
        <section className="bg-white rounded-3xl p-6 md:p-8 border border-purple-100 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-gray-900">{t('report.what_happened')}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  isRecording
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                }`}
              >
                {isRecording ? (
                  <>
                    <FaStop className="w-3.5 h-3.5" />
                    <span>{t('report.stop')}</span>
                  </>
                ) : (
                  <>
                    <FaMicrophone className="w-3.5 h-3.5" />
                    <span>{t('report.record')}</span>
                  </>
                )}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,audio/*"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-gray-800 hover:bg-purple-100"
              >
                <FaPaperclip className="w-3.5 h-3.5" />
                <span>{t('report.add_proof')} ({evidence.length})</span>
              </button>
            </div>
          </div>

          {isTranscribing && (
            <p className="text-xs font-medium text-purple-700 bg-purple-50 px-3 py-2 rounded-lg">
              {t('report.loading')}
            </p>
          )}

          <textarea
            rows={4}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder={t('report.story_placeholder')}
            className="w-full rounded-2xl bg-purple-50/40 border border-purple-200 p-4 text-sm md:text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder={t('report.area_placeholder')}
                aria-label={t('report.area_placeholder')}
                className="flex-1 px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs md:text-sm text-gray-900 focus:outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={handleDetectArea}
                disabled={detectingArea}
                className="px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-700 hover:bg-purple-100 shrink-0"
              >
                {detectingArea ? t('report.detecting_area') : t('report.detect_area')}
              </button>
            </div>

            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as IncidentTimeframe)}
              aria-label={t('report.timeframe_label')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs md:text-sm text-gray-900 focus:outline-none focus:border-purple-500"
            >
              <option value="within_24h">{t('report.timeframe_today')}</option>
              <option value="within_72h">{t('report.timeframe_week')}</option>
              <option value="earlier_week">{t('report.timeframe_earlier')}</option>
              <option value="ongoing">{t('report.timeframe_now')}</option>
            </select>
          </div>

          {evidence.length > 0 && (
            <ul className="space-y-2">
              {evidence.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 text-xs bg-purple-50/40 px-3 py-2.5 rounded-xl border border-purple-100"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-800 truncate">
                      {item.label}{' '}
                      <span className="text-emerald-700 font-semibold">
                        · Metadata stripped
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEvidence((prev) => prev.filter((e) => e.id !== item.id))
                      }
                      className="text-rose-600 hover:underline ml-2 shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                  {item.kind === 'audio' && item.dataUrl && (
                    <audio controls className="w-full h-8" src={item.dataUrl} />
                  )}
                  {item.kind === 'image' && item.dataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.dataUrl}
                      alt={item.label}
                      className="max-h-28 w-auto rounded-lg border border-purple-100 object-contain self-start"
                    />
                  )}
                </li>
              ))}
            </ul>
          )}

          {errorMsg && (
            <p className="text-xs md:text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2">
              {errorMsg}
            </p>
          )}

          {offlineQueuedNotice && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold space-y-2">
              <p>{offlineQueuedNotice}</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="tel:991"
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold"
                >
                  {t('offline_banner.call_991')}
                </a>
                <a
                  href="tel:7755"
                  className="px-3 py-1 rounded-lg bg-purple-700 text-white font-bold"
                >
                  {t('offline_banner.helpline_7755')}
                </a>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-gray-600">
              {t('report.badge')}
            </span>
            <button
              type="button"
              onClick={handleOrganizeCase}
              disabled={isOrganizing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              <span>{isOrganizing ? t('report.organizing_btn') : t('report.submit_btn')}</span>
              <FaArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Simple Case Code Result */}
        <section
          id="case-code-card"
          className="bg-white rounded-3xl p-6 border-2 border-purple-700 shadow-sm flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="px-4 py-2.5 rounded-xl bg-purple-50 border border-purple-200">
                <span className="font-mono text-xl font-bold text-gray-900">
                  {createdCase ? createdCase.code : 'ALW-••••'}
                </span>
              </div>
              <div>
                <p className="text-base font-bold text-gray-900">
                  {t('report.save_code_title')}
                </p>
                <p className="text-xs text-gray-600">
                  {t('report.save_code_desc')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!createdCase}
                onClick={handleCopyCode}
                className="px-4 py-2.5 rounded-xl bg-purple-50 border border-purple-200 text-sm font-bold text-purple-700 disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                {copiedCode && <FaCheck className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{copiedCode ? t('report.copied') : t('report.copy')}</span>
              </button>
              <Link
                href="/my-case"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm hover:opacity-95"
              >
                <span>{t('report.open_my_case')}</span>
                <FaArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {createdCase && (
            <div className="pt-4 border-t border-purple-100 flex flex-col gap-2 text-xs md:text-sm text-gray-700">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                    createdCase.urgency === 'urgent'
                      ? 'bg-rose-100 text-rose-800'
                      : createdCase.urgency === 'rising'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {createdCase.urgency === 'urgent'
                    ? t('report.urgency_urgent')
                    : createdCase.urgency === 'rising'
                    ? t('report.urgency_rising')
                    : t('report.urgency_stable')}
                </span>
                {createdCase.ai.evidenceWindow72h && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                    <FaClock className="w-3 h-3" />
                    {t('report.evidence_72h')}
                  </span>
                )}
                {createdCase.roles.map((r) => (
                  <span
                    key={r}
                    className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold"
                  >
                    {t(`report.role_${r}`)}
                  </span>
                ))}
              </div>
              <p>
                <strong className="text-gray-900">{t('report.ai_summary')}</strong>{' '}
                {createdCase.ai.redactedSummary}
              </p>
              <p>
                <strong className="text-gray-900">{t('report.next_step')}</strong>{' '}
                {createdCase.ai.nextOneStep}
              </p>
              {matchedOrgs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-semibold text-gray-600">
                    {t('report.matched_orgs')}
                  </span>
                  {matchedOrgs.map((org) => (
                    <span
                      key={org.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                    >
                      <FaShieldAlt className="w-3 h-3" />
                      {org.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-purple-50 text-purple-700 font-semibold">
          Loading...
        </div>
      }
    >
      <ReportPageContent />
    </Suspense>
  );
}
