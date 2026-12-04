'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FaCheckCircle,
  FaPaperPlane,
  FaPlus,
  FaLock,
  FaMicrophone,
  FaImage,
  FaFileAlt,
  FaComments,
  FaClipboardList,
  FaUserShield,
  FaHandsHelping,
} from 'react-icons/fa';
import {
  CaseOffer,
  CaseStatus,
  ContactMethod,
  RevealLevel,
  SupportCase,
} from '@/lib/caseTypes';
import { stripFileMetadata } from '@/utils/stripMetadata';
import CaseInterviewsReporterPanel from '@/app/components/CaseInterviewsReporterPanel';
import { useLanguage } from '@/contexts/LanguageContext';

type CaseTab = 'help' | 'chat' | 'interviews' | 'privacy';

const SIMPLE_STEPS: { key: string; labelKey: string; matches: CaseStatus[] }[] = [
  { key: 'sent', labelKey: 'my_case.step1', matches: ['submitted'] },
  { key: 'review', labelKey: 'my_case.step2', matches: ['under_review'] },
  {
    key: 'connected',
    labelKey: 'my_case.step3',
    matches: ['accepted', 'contact_made', 'service_given'],
  },
  { key: 'done', labelKey: 'my_case.step4', matches: ['closed'] },
];

function getSimpleStepIndex(status: CaseStatus): number {
  const idx = SIMPLE_STEPS.findIndex((s) => s.matches.includes(status));
  return idx === -1 ? 0 : idx;
}

function getFriendlyStatusText(status: CaseStatus, t: (k: string) => string): string {
  switch (status) {
    case 'submitted':
      return t('my_case.status_open');
    case 'under_review':
      return t('my_case.step2');
    case 'accepted':
    case 'contact_made':
    case 'service_given':
      return t('my_case.status_matched');
    case 'closed':
      return t('my_case.status_closed');
  }
}

export default function MyCasePage() {
  const { t } = useLanguage();
  const [codeInput, setCodeInput] = useState('');
  const [activeCase, setActiveCase] = useState<SupportCase | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<CaseTab>('help');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [firstNameDraft, setFirstNameDraft] = useState('');
  const [contactDraft, setContactDraft] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCase = useCallback(async (codeToLoad: string, silent = false) => {
    const clean = codeToLoad.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Please type your secret case code first.');
      return;
    }
    if (!silent) setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cases/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'We could not find that code.');
      const loaded = data.case as SupportCase;
      setActiveCase(loaded);
      if (!silent) setCodeInput(loaded.code);

      const preferredOffer =
        loaded.offers.find((o) => o.status === 'accepted') ||
        loaded.offers.find((o) => o.status === 'offered') ||
        loaded.offers[0];
      if (preferredOffer) {
        setSelectedOrgId((prev) =>
          loaded.offers.some((o) => o.orgId === prev)
            ? prev
            : preferredOffer.orgId
        );
        if (!silent) {
          setFirstNameDraft(preferredOffer.revealedFirstName || '');
          setContactDraft(preferredOffer.revealedContact || '');
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open case.');
      setActiveCase(null);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem('alewlsh_my_case_codes');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!activeCase?.code) return;
    const timer = setInterval(() => {
      loadCase(activeCase.code, true);
    }, 4000);
    return () => clearInterval(timer);
  }, [activeCase?.code, loadCase]);

  const selectedOffer: CaseOffer | undefined = activeCase?.offers.find(
    (o) => o.orgId === selectedOrgId
  );

  useEffect(() => {
    const match = activeCase?.offers.find((o) => o.orgId === selectedOrgId);
    if (match) {
      setFirstNameDraft(match.revealedFirstName || '');
      setContactDraft(match.revealedContact || '');
    }
    // Intentionally sync drafts only when switching the selected organization
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrgId]);

  const handlePatchOffer = async (
    orgId: string,
    payload: {
      action?: 'accept_offer';
      revealLevel?: RevealLevel;
      revealedFirstName?: string;
      revealedContact?: string;
      contactMethod?: ContactMethod;
    },
    flashText?: string
  ) => {
    if (!activeCase) return;
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(activeCase.code)}/offers`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orgId, ...payload }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update your choice. Please try again.');
        return;
      }
      if (data.case) {
        setActiveCase(data.case);
        if (flashText) {
          setSavedNote(flashText);
          setTimeout(() => setSavedNote(null), 3000);
        }
      }
    } catch {
      setErrorMsg('Connection error. Please try again.');
    }
  };

  const handleCheckIn = async (status: 'safe' | 'urgent_help') => {
    if (!activeCase) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIn: status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Check-in failed. Please try again.');
        return;
      }
      if (data.case) {
        setActiveCase(data.case);
        setSavedNote(
          status === 'safe'
            ? 'Saved: You checked in as safe.'
            : 'Alert sent: Marked as needing urgent help.'
        );
        setTimeout(() => setSavedNote(null), 3000);
      }
    } catch {
      setErrorMsg('Connection error during check-in.');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !selectedOrgId || !chatInput.trim()) return;
    setSendingMsg(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(activeCase.code)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orgId: selectedOrgId,
            senderRole: 'survivor',
            body: chatInput.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Message could not be sent.');
        return;
      }
      if (data.case) {
        setActiveCase(data.case);
        setChatInput('');
      }
    } catch {
      setErrorMsg('Connection error sending message.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleAddProof = async (files: FileList | null) => {
    if (!activeCase || !files || files.length === 0) return;
    const items = [];
    for (const file of Array.from(files)) {
      try {
        items.push(await stripFileMetadata(file, 'followup'));
      } catch {
        // skip
      }
    }
    if (items.length === 0) return;
    const res = await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addEvidence: items }),
    });
    const data = await res.json();
    if (res.ok && data.case) {
      setActiveCase(data.case);
      setSavedNote('File added safely (personal location info removed).');
      setTimeout(() => setSavedNote(null), 3000);
    }
  };

  const handleLockCase = () => {
    setActiveCase(null);
    setCodeInput('');
    setSelectedOrgId('');
    setActiveTab('help');
    setErrorMsg(null);
  };

  const currentStepIdx = activeCase ? getSimpleStepIndex(activeCase.status) : 0;
  const orgMessages =
    activeCase?.messages.filter((m) => m.orgId === selectedOrgId) || [];
  const visibleOffers =
    activeCase?.offers.filter((o) => o.status !== 'declined') || [];
  const pendingInterviewCount =
    (activeCase?.writtenInterviews || []).filter(
      (w) => w.status === 'awaiting_reporter'
    ).length +
    (activeCase?.scheduledInterviews || []).filter((s) => s.status === 'invited')
      .length;
  const totalInterviewCount =
    (activeCase?.writtenInterviews || []).length +
    (activeCase?.scheduledInterviews || []).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/50 to-white py-10 px-4">
      <main className="max-w-3xl mx-auto flex flex-col gap-5">
        {/* Step 0: Enter Secret Code */}
        {!activeCase && !loading && (
          <section className="bg-white rounded-3xl p-8 border border-purple-200 shadow-sm max-w-md w-full mx-auto flex flex-col items-center text-center gap-4 mt-10">
            <span className="w-14 h-14 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
              <FaLock className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {t('my_case.unlock_title')}
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                {t('my_case.unlock_subtitle')}
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadCase(codeInput);
              }}
              className="w-full flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder={t('my_case.code_placeholder')}
                aria-label={t('my_case.unlock_title')}
                autoFocus
                className="flex-1 px-4 py-3 rounded-xl bg-purple-50/60 border border-purple-200 font-mono text-base text-center sm:text-left text-gray-900 focus:outline-none focus:border-purple-600"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm hover:opacity-95"
              >
                {t('my_case.unlock_btn')}
              </button>
            </form>

            {errorMsg && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 w-full">
                {errorMsg}
              </p>
            )}

            <Link
              href="/report"
              className="text-xs font-semibold text-purple-700 hover:underline pt-1"
            >
              {t('my_case.need_start')} {t('my_case.start_here')}
            </Link>
          </section>
        )}

        {loading && (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-600 border border-purple-100 mt-10">
            {t('my_case.loading_case')}
          </div>
        )}

        {/* Unlocked Simple View */}
        {!loading && activeCase && (
          <>
            {/* Simple Header */}
            <section className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {t('my_case.badge')}
                  </span>
                  <h1 className="font-mono text-xl font-bold text-gray-900">
                    {activeCase.code}
                  </h1>
                </div>
                <p className="text-sm font-semibold text-purple-800 mt-0.5">
                  {getFriendlyStatusText(activeCase.status, t)}
                </p>
              </div>

              <button
                type="button"
                onClick={handleLockCase}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold text-gray-800 hover:bg-gray-200"
              >
                <FaLock className="w-3.5 h-3.5" />
                <span>{t('my_case.lock_btn')}</span>
              </button>
            </section>

            {/* Pending action alert if organization asked questions or sent interview invite */}
            {pendingInterviewCount > 0 && activeTab !== 'interviews' && (
              <button
                type="button"
                onClick={() => setActiveTab('interviews')}
                className="w-full text-left px-4 py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm font-bold flex items-center justify-between gap-3 hover:bg-amber-100 transition-colors"
              >
                <span>
                  You have {pendingInterviewCount} new request
                  {pendingInterviewCount === 1 ? '' : 's'} (questions or meeting
                  invite).
                </span>
                <span className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs shrink-0">
                  Open →
                </span>
              </button>
            )}

            {savedNote && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                {savedNote}
              </div>
            )}

            {errorMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Simple 4-Tab Menu */}
            <nav
              aria-label="Case sections"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-2 rounded-2xl border border-purple-100 shadow-sm"
            >
              {(
                [
                  {
                    id: 'help',
                    label: t('my_case.tab_offers'),
                    icon: FaHandsHelping,
                  },
                  {
                    id: 'chat',
                    label: `${t('my_case.tab_chat')}${orgMessages.length ? ` (${orgMessages.length})` : ''}`,
                    icon: FaComments,
                  },
                  {
                    id: 'interviews',
                    label: `${t('my_case.tab_questions')}${totalInterviewCount ? ` (${totalInterviewCount})` : ''}`,
                    icon: FaClipboardList,
                    badge: pendingInterviewCount,
                  },
                  {
                    id: 'privacy',
                    label: t('my_case.tab_privacy'),
                    icon: FaUserShield,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                        : 'text-gray-700 hover:bg-purple-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    {'badge' in tab && tab.badge ? (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-gray-900 text-[10px] font-black">
                        {tab.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            {/* TAB 1: Support Offers & Progress */}
            {activeTab === 'help' && (
              <section className="space-y-4">
                {/* Simple 4-step progress */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-gray-900">
                    Where your case is right now
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {SIMPLE_STEPS.map((step, idx) => {
                      const done = idx < currentStepIdx;
                      const current = idx === currentStepIdx;
                      return (
                        <div
                          key={step.key}
                          className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                            current
                              ? 'bg-purple-100 border border-purple-500 text-purple-950'
                              : done
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-gray-50 text-gray-400'
                          }`}
                        >
                          <FaCheckCircle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              current
                                ? 'text-purple-700'
                                : done
                                ? 'text-emerald-600'
                                : 'text-gray-300'
                            }`}
                          />
                          <span>{t(step.labelKey)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Organizations offering help */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Organizations Ready to Help You
                    </h2>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Pick an organization below to accept their help or chat with them privately.
                    </p>
                  </div>

                  {visibleOffers.length === 0 ? (
                    <p className="text-sm text-gray-600 bg-purple-50/50 p-4 rounded-xl">
                      {t('my_case.offers_empty')}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {visibleOffers.map((offer) => (
                        <div
                          key={offer.id}
                          className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            offer.status === 'accepted'
                              ? 'bg-emerald-50/50 border-emerald-300'
                              : 'bg-purple-50/40 border-purple-100'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <strong className="text-sm text-gray-900">
                                {offer.orgName}
                              </strong>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-purple-200 text-purple-800">
                                {offer.status === 'accepted'
                                  ? t('my_case.accepted_badge')
                                  : t('my_case.step2')}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">
                              {offer.message || t('my_case.status_open')}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {offer.status !== 'accepted' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrgId(offer.orgId);
                                  handlePatchOffer(
                                    offer.orgId,
                                    { action: 'accept_offer' },
                                    `${t('my_case.accepted_badge')} — ${offer.orgName}.`
                                  );
                                }}
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold"
                              >
                                {t('my_case.accept_offer')}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOrgId(offer.orgId);
                                setActiveTab('chat');
                              }}
                              className="px-4 py-2 rounded-xl bg-white border border-purple-200 text-purple-800 text-xs font-bold hover:bg-purple-50"
                            >
                              {t('my_case.tab_chat')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Simple 2-button Check-in */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      Quick Safety Check-in
                    </h2>
                    <p className="text-xs text-gray-600">
                      {activeCase.lastCheckIn
                        ? `Last check-in: ${
                            activeCase.lastCheckIn.status === 'safe'
                              ? 'I am safe'
                              : 'Need urgent help'
                          }`
                        : 'Let organizations know how you are right now.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleCheckIn('safe')}
                      className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold border border-emerald-200 hover:bg-emerald-100"
                    >
                      I am safe
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckIn('urgent_help')}
                      className="px-4 py-2 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold border border-rose-200 hover:bg-rose-100"
                    >
                      Need urgent help
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* TAB 2: Simple Anonymous Chat */}
            {activeTab === 'chat' && (
              <section className="bg-white rounded-2xl p-5 border border-purple-200 shadow-sm flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Private Chat
                    </h2>
                    <p className="text-xs text-gray-500">
                      Your identity stays hidden unless you choose to share it.
                    </p>
                  </div>

                  {visibleOffers.length > 1 && (
                    <select
                      value={selectedOrgId}
                      onChange={(e) => setSelectedOrgId(e.target.value)}
                      aria-label="Choose organization"
                      className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-900"
                    >
                      {visibleOffers.map((o) => (
                        <option key={o.orgId} value={o.orgId}>
                          {o.orgName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {selectedOffer && (
                  <p className="text-xs font-semibold text-purple-800">
                    Chatting with: {selectedOffer.orgName}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 min-h-[220px] max-h-[340px] overflow-y-auto p-3 rounded-2xl bg-purple-50/30 border border-purple-100">
                  {orgMessages.length === 0 ? (
                    <p className="text-xs text-gray-500 text-center my-auto">
                      {t('my_case.chat_empty')}
                    </p>
                  ) : (
                    orgMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm ${
                          msg.senderRole === 'survivor'
                            ? 'self-end bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                            : 'self-start bg-white border border-purple-100 text-gray-900'
                        }`}
                      >
                        <p>{msg.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t('my_case.chat_placeholder')}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !selectedOrgId || !chatInput.trim()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                  >
                    <span>{sendingMsg ? t('my_case.sending_btn') : t('my_case.send_btn')}</span>
                    <FaPaperPlane className="w-3 h-3" />
                  </button>
                </form>
              </section>
            )}

            {/* TAB 3: Written Questions & Scheduled Meetings (Method A & Method B) */}
            {activeTab === 'interviews' && (
              <section className="space-y-4">
                {totalInterviewCount === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-purple-100 shadow-sm text-center space-y-2">
                    <FaClipboardList className="w-8 h-8 text-purple-300 mx-auto" />
                    <h2 className="text-base font-bold text-gray-900">
                      {t('interviews.no_questions')}
                    </h2>
                    <p className="text-xs text-gray-600 max-w-md mx-auto">
                      {t('interviews.qa_subtitle')}
                    </p>
                  </div>
                ) : (
                  <CaseInterviewsReporterPanel
                    caseData={activeCase}
                    onCaseUpdated={(updated) => setActiveCase(updated)}
                  />
                )}
              </section>
            )}

            {/* TAB 4: My Privacy & Files */}
            {activeTab === 'privacy' && (
              <section className="space-y-4">
                {/* Identity choice */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm space-y-3">
                  <h2 className="text-base font-bold text-gray-900">
                    {t('my_case.privacy_title')}
                  </h2>
                  <p className="text-xs text-gray-600">{t('my_case.privacy_desc')}</p>
                  {selectedOffer ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'anonymous', label: 'Keep me anonymous' },
                            { id: 'first_name', label: 'First name only' },
                            { id: 'full_details', label: 'Share contact info' },
                          ] as { id: RevealLevel; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              handlePatchOffer(
                                selectedOffer.orgId,
                                {
                                  revealLevel: opt.id,
                                  revealedFirstName:
                                    opt.id === 'anonymous' ? '' : firstNameDraft,
                                  revealedContact:
                                    opt.id === 'full_details' ? contactDraft : '',
                                },
                                'Privacy preference updated.'
                              )
                            }
                            className={`px-3 py-2.5 rounded-xl text-xs font-bold text-center transition-colors ${
                              selectedOffer.revealLevel === opt.id
                                ? 'bg-purple-700 text-white'
                                : 'bg-purple-50/50 border border-purple-200 text-gray-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {selectedOffer.revealLevel !== 'anonymous' && (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={firstNameDraft}
                            onChange={(e) => setFirstNameDraft(e.target.value)}
                            placeholder="Your first name"
                            className="w-full px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                          />
                          {selectedOffer.revealLevel === 'full_details' && (
                            <input
                              type="text"
                              value={contactDraft}
                              onChange={(e) => setContactDraft(e.target.value)}
                              placeholder="Safe phone number or best time to reach you"
                              className="w-full px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handlePatchOffer(
                                selectedOffer.orgId,
                                {
                                  revealLevel: selectedOffer.revealLevel,
                                  revealedFirstName: firstNameDraft,
                                  revealedContact: contactDraft,
                                },
                                'Saved.'
                              )
                            }
                            className="px-4 py-1.5 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold"
                          >
                            Save Details
                          </button>
                        </div>
                      )}

                      <div className="pt-2 border-t border-purple-100 space-y-2">
                        <span className="text-xs font-semibold text-gray-700 block">
                          How do you want them to contact you?
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'in_app_chat', label: 'In-app chat' },
                              { id: 'safe_call', label: 'Safe call' },
                              { id: 'clinic_visit', label: 'Visit' },
                            ] as { id: ContactMethod; label: string }[]
                          ).map((method) => (
                            <button
                              key={method.id}
                              type="button"
                              onClick={() =>
                                handlePatchOffer(
                                  selectedOffer.orgId,
                                  { contactMethod: method.id },
                                  'Contact choice saved.'
                                )
                              }
                              className={`px-2 py-2 rounded-xl text-xs font-bold text-center ${
                                selectedOffer.contactMethod === method.id
                                  ? 'bg-purple-100 border border-purple-600 text-purple-900'
                                  : 'bg-purple-50/40 border border-purple-200 text-gray-700'
                              }`}
                            >
                              {method.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-gray-500">
                      Available once an organization is matched.
                    </p>
                  )}
                </div>

                {/* Story summary & Files */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-gray-900">
                      {t('my_case.add_proof_title')}
                    </h2>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,audio/*"
                      className="hidden"
                      onChange={(e) => handleAddProof(e.target.files)}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 text-xs font-bold text-purple-700 hover:bg-purple-100"
                    >
                      <FaPlus className="w-3 h-3" />
                      <span>{t('my_case.upload_more_btn')}</span>
                    </button>
                  </div>

                  <p className="text-sm text-gray-700 leading-relaxed bg-purple-50/40 p-3.5 rounded-xl border border-purple-100">
                    {activeCase.ai.redactedSummary}
                  </p>

                  {activeCase.evidence.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      <div className="flex flex-wrap gap-2">
                        {activeCase.evidence.map((ev) => (
                          <span
                            key={ev.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-100 text-xs text-gray-800"
                          >
                            {ev.kind === 'audio' ? (
                              <FaMicrophone className="w-3 h-3 text-rose-600" />
                            ) : ev.kind === 'image' ? (
                              <FaImage className="w-3 h-3 text-purple-700" />
                            ) : (
                              <FaFileAlt className="w-3 h-3 text-gray-600" />
                            )}
                            <span>{ev.label}</span>
                          </span>
                        ))}
                      </div>
                      {activeCase.evidence.map((ev) =>
                        ev.kind === 'audio' && ev.dataUrl ? (
                          <audio
                            key={`${ev.id}-play`}
                            controls
                            className="w-full h-9"
                            src={ev.dataUrl}
                          />
                        ) : ev.kind === 'image' && ev.dataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={`${ev.id}-img`}
                            src={ev.dataUrl}
                            alt={ev.label}
                            className="max-h-36 w-auto rounded-xl border border-purple-100 object-contain"
                          />
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
