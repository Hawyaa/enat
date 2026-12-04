'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FaClock,
  FaCheckCircle,
  FaDotCircle,
  FaMicrophone,
  FaImage,
  FaFileAlt,
  FaPaperPlane,
  FaPlus,
  FaLock,
} from 'react-icons/fa';
import {
  CaseOffer,
  CaseStatus,
  ContactMethod,
  RevealLevel,
  SupportCase,
} from '@/lib/caseTypes';
import { stripFileMetadata } from '@/utils/stripMetadata';

const PROGRESS_STEPS: { key: string; label: string; matches: CaseStatus[] }[] = [
  { key: 'submitted', label: 'Submitted', matches: ['submitted'] },
  { key: 'under_review', label: 'Under review', matches: ['under_review'] },
  { key: 'accepted', label: 'Accepted', matches: ['accepted'] },
  {
    key: 'in_progress',
    label: 'In progress',
    matches: ['contact_made', 'service_given'],
  },
  { key: 'closed', label: 'Closed', matches: ['closed'] },
];

function getStepIndex(status: CaseStatus): number {
  const idx = PROGRESS_STEPS.findIndex((s) => s.matches.includes(status));
  return idx === -1 ? 0 : idx;
}

function format72hLeft(incidentIso: string): string {
  const endMs = new Date(incidentIso).getTime() + 72 * 60 * 60 * 1000;
  const diffMs = endMs - Date.now();
  if (diffMs <= 0) return '72h ended';
  const hours = Math.floor(diffMs / 3600000);
  return `${hours}h left (72h window)`;
}

function MyCaseContent() {
  const [codeInput, setCodeInput] = useState('');
  const [activeCase, setActiveCase] = useState<SupportCase | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [firstNameDraft, setFirstNameDraft] = useState('');
  const [contactDraft, setContactDraft] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCase = useCallback(async (codeToLoad: string, silent = false) => {
    const clean = codeToLoad.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Please enter your secret case code.');
      return;
    }
    if (!silent) setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cases/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Case not found');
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
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load case');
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
    if (selectedOffer) {
      setFirstNameDraft(selectedOffer.revealedFirstName || '');
      setContactDraft(selectedOffer.revealedContact || '');
    }
  }, [selectedOrgId, selectedOffer]);

  const handlePatchOffer = async (
    orgId: string,
    payload: {
      action?: 'accept_offer';
      revealLevel?: RevealLevel;
      revealedFirstName?: string;
      revealedContact?: string;
      contactMethod?: ContactMethod;
    }
  ) => {
    if (!activeCase) return;
    const res = await fetch(
      `/api/cases/${encodeURIComponent(activeCase.code)}/offers`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, ...payload }),
      }
    );
    const data = await res.json();
    if (res.ok && data.case) setActiveCase(data.case);
  };

  const handleCheckIn = async (status: 'safe' | 'urgent_help') => {
    if (!activeCase) return;
    const res = await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkIn: status }),
    });
    const data = await res.json();
    if (res.ok && data.case) setActiveCase(data.case);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !selectedOrgId || !chatInput.trim()) return;
    setSendingMsg(true);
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
      if (res.ok && data.case) {
        setActiveCase(data.case);
        setChatInput('');
      }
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
    if (res.ok && data.case) setActiveCase(data.case);
  };

  const currentStepIdx = activeCase ? getStepIndex(activeCase.status) : 0;
  const orgMessages =
    activeCase?.messages.filter((m) => m.orgId === selectedOrgId) || [];
  const visibleOffers =
    activeCase?.offers.filter((o) => o.status !== 'declined') || [];

  const handleLockCase = () => {
    setActiveCase(null);
    setCodeInput('');
    setSelectedOrgId('');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-10 px-4 sm:px-6">
      <main className="max-w-5xl mx-auto flex flex-col gap-5">
        {!activeCase && !loading && (
          <section className="bg-white rounded-3xl p-8 border border-purple-200 shadow-sm max-w-lg w-full mx-auto flex flex-col items-center text-center gap-4 mt-8">
            <span className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
              <FaLock className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Enter your secret case code
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Your case stays hidden until you enter your code.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadCase(codeInput);
              }}
              className="w-full flex items-center gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="ALW-XXXX"
                aria-label="Secret case code"
                autoFocus
                className="flex-1 px-4 py-2.5 rounded-xl bg-purple-50/50 border border-purple-200 font-mono text-sm text-gray-900 focus:outline-none focus:border-purple-600"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm hover:opacity-95"
              >
                Open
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
              Need to start a new case?
            </Link>
          </section>
        )}

        {loading && (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-600 border border-purple-100">
            Unlocking your case...
          </div>
        )}

        {!loading && activeCase && (
          <>
            {/* Top Case Bar */}
            <section className="bg-white rounded-2xl p-5 border border-purple-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-mono text-xl font-bold text-gray-900">
                  {activeCase.code}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                    activeCase.urgency === 'urgent'
                      ? 'bg-rose-100 text-rose-800'
                      : activeCase.urgency === 'rising'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {activeCase.urgency}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                  <FaClock className="w-3.5 h-3.5" />
                  <span>{format72hLeft(activeCase.incidentTimestamp)}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadCase(codeInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="ALW-XXXX"
                    aria-label="Switch case code"
                    className="w-28 px-3 py-1.5 rounded-lg bg-purple-50/50 border border-purple-200 font-mono text-xs text-gray-900 focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-xs font-bold text-purple-700 hover:bg-purple-100"
                  >
                    Open
                  </button>
                </form>
                <button
                  type="button"
                  onClick={handleLockCase}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 text-xs font-bold text-gray-700 hover:bg-gray-200"
                >
                  <FaLock className="w-3 h-3" />
                  <span>Lock</span>
                </button>
              </div>
            </section>
            {/* 5-Step Status Bar */}
            <section className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PROGRESS_STEPS.map((step, idx) => {
                const isCompleted = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                return (
                  <div
                    key={step.key}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                      isCurrent
                        ? 'bg-purple-100 border border-purple-600 text-purple-900'
                        : isCompleted
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-gray-50 text-gray-500'
                    }`}
                  >
                    {isCompleted ? (
                      <FaCheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : isCurrent ? (
                      <FaDotCircle className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                    ) : (
                      <FaClock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    )}
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </section>

            {/* Clean Two-Column Layout */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: AI Summary, Proof, Who knows my name */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <article className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-gray-900">AI Summary</h2>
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline"
                    >
                      <FaPlus className="w-3 h-3" />
                      <span>Add proof</span>
                    </button>
                  </div>

                  <p className="text-sm text-gray-700 leading-relaxed">
                    {activeCase.ai.redactedSummary}
                  </p>

                  {activeCase.evidence.length > 0 && (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {activeCase.evidence.map((ev) => (
                          <span
                            key={ev.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-100 text-xs text-gray-800"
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
                            className="w-full h-8"
                            src={ev.dataUrl}
                          />
                        ) : ev.kind === 'image' && ev.dataUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={`${ev.id}-img`}
                            src={ev.dataUrl}
                            alt={ev.label}
                            className="max-h-28 w-auto rounded-lg border border-purple-100 object-contain self-start"
                          />
                        ) : null
                      )}
                    </div>
                  )}

                  <div className="pt-2 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-gray-500">Check-in:</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCheckIn('safe')}
                        className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200"
                      >
                        Safe for now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCheckIn('urgent_help')}
                        className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 text-xs font-semibold border border-rose-200"
                      >
                        Need urgent help
                      </button>
                    </div>
                  </div>
                  {activeCase.lastCheckIn && (
                    <p className="text-[11px] text-purple-800">
                      Checked in ({activeCase.lastCheckIn.status === 'safe' ? 'Safe' : 'Urgent help'})
                    </p>
                  )}
                </article>

                {/* Who knows my name */}
                <article className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-gray-900">
                      Who knows my name
                    </h2>
                    {selectedOffer && (
                      <button
                        type="button"
                        onClick={() =>
                          handlePatchOffer(selectedOffer.orgId, {
                            revealLevel: 'anonymous',
                            revealedFirstName: '',
                            revealedContact: '',
                          })
                        }
                        className="text-xs font-bold text-rose-700 hover:underline"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>

                  {selectedOffer ? (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'anonymous', label: 'Anonymous' },
                            { id: 'first_name', label: 'First name' },
                            { id: 'full_details', label: 'Full details' },
                          ] as { id: RevealLevel; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              handlePatchOffer(selectedOffer.orgId, {
                                revealLevel: opt.id,
                                revealedFirstName:
                                  opt.id === 'anonymous' ? '' : firstNameDraft,
                                revealedContact:
                                  opt.id === 'full_details' ? contactDraft : '',
                              })
                            }
                            className={`px-2 py-2 rounded-lg text-xs font-bold text-center transition-colors ${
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
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={firstNameDraft}
                            onChange={(e) => setFirstNameDraft(e.target.value)}
                            placeholder="First name"
                            className="w-full px-3 py-1.5 rounded-lg bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                          />
                          {selectedOffer.revealLevel === 'full_details' && (
                            <input
                              type="text"
                              value={contactDraft}
                              onChange={(e) => setContactDraft(e.target.value)}
                              placeholder="Safe phone or callback time"
                              className="w-full px-3 py-1.5 rounded-lg bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handlePatchOffer(selectedOffer.orgId, {
                                revealLevel: selectedOffer.revealLevel,
                                revealedFirstName: firstNameDraft,
                                revealedContact: contactDraft,
                              })
                            }
                            className="px-3 py-1 rounded-lg bg-purple-100 text-purple-800 text-xs font-bold"
                          >
                            Save
                          </button>
                        </div>
                      )}

                      <div className="flex flex-col gap-1.5 pt-1">
                        <span className="text-xs font-semibold text-gray-600">
                          Contact preference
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
                                handlePatchOffer(selectedOffer.orgId, {
                                  contactMethod: method.id,
                                })
                              }
                              className={`px-2 py-1.5 rounded-lg text-xs font-bold text-center ${
                                selectedOffer.contactMethod === method.id
                                  ? 'bg-purple-100 border border-purple-600 text-purple-800'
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
                </article>
              </div>

              {/* Right: Offers & Chat */}
              <div className="lg:col-span-7 flex flex-col gap-5">
                <article className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-col gap-3">
                  <h2 className="text-base font-bold text-gray-900">
                    Offers ({visibleOffers.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {visibleOffers.map((offer) => {
                      const isSelected = offer.orgId === selectedOrgId;
                      return (
                        <div
                          key={offer.id}
                          onClick={() => setSelectedOrgId(offer.orgId)}
                          className={`cursor-pointer p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                            offer.status === 'accepted'
                              ? 'bg-emerald-50/40 border-emerald-300'
                              : 'bg-purple-50/40 border-purple-100'
                          } ${isSelected ? 'ring-2 ring-purple-600' : ''}`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-gray-900">
                                {offer.orgName}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                                  offer.status === 'accepted'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : offer.status === 'offered'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {offer.status === 'pending_review'
                                  ? 'Reviewing'
                                  : offer.status === 'offered'
                                  ? 'Offer'
                                  : 'Accepted'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">
                              {offer.message || 'Reviewing your privacy-safe summary.'}
                            </p>
                          </div>

                          {offer.status === 'accepted' ? (
                            <span className="text-xs font-bold text-emerald-800">
                              Chatting below
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOrgId(offer.orgId);
                                handlePatchOffer(offer.orgId, {
                                  action: 'accept_offer',
                                });
                              }}
                              className="w-full py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold"
                            >
                              Accept
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>

                <article className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center gap-2 border-b border-purple-100 pb-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <h2 className="text-base font-bold text-gray-900">
                      Chat · {selectedOffer?.orgName || 'Organization'}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-2 min-h-[180px] max-h-[300px] overflow-y-auto">
                    {orgMessages.length === 0 ? (
                      <p className="text-xs text-gray-500 text-center my-auto">
                        No messages yet. Message anonymously below anytime.
                      </p>
                    ) : (
                      orgMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`max-w-md p-3 rounded-xl text-sm ${
                            msg.senderRole === 'survivor'
                              ? 'self-end bg-purple-100 text-gray-900'
                              : 'self-start bg-gray-100 text-gray-900'
                          }`}
                        >
                          <p>{msg.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={handleSendMessage}
                    className="flex items-center gap-2 pt-2 border-t border-purple-100"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Message anonymously..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-500"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !selectedOrgId || !chatInput.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                    >
                      <span>Send</span>
                      <FaPaperPlane className="w-3 h-3" />
                    </button>
                  </form>
                </article>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default function MyCasePage() {
  return <MyCaseContent />;
}
