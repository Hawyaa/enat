'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FaCheckCircle,
  FaLock,
  FaEyeSlash,
  FaPaperPlane,
  FaMagic,
  FaClock,
  FaSignInAlt,
} from 'react-icons/fa';
import {
  CaseMessage,
  CaseOffer,
  CaseStatus,
  ContactMethod,
  IncidentTimeframe,
  RevealLevel,
  SupportRole,
  UrgencyLevel,
  VerifiedOrganization,
} from '@/lib/caseTypes';

interface ProjectedOrgCase {
  code: string;
  area: string;
  timeframe: IncidentTimeframe;
  incidentTimestamp: string;
  status: CaseStatus;
  urgency: UrgencyLevel;
  matchingRoles: SupportRole[];
  allRoles: SupportRole[];
  escalatedToTier2: boolean;
  roleSummary: string;
  evidenceCount: number;
  evidenceWindow72h: boolean;
  missingDetails: string[];
  suggestedQuestions: string[];
  recommendedOrgIds: string[];
  offer: CaseOffer | null;
  revealLevel: RevealLevel;
  identityLabel: string;
  revealedContact: string | null;
  contactMethod: ContactMethod;
  messages: CaseMessage[];
  createdAt: string;
  updatedAt: string;
}

function format72hLeft(incidentIso: string): string {
  const endMs = new Date(incidentIso).getTime() + 72 * 60 * 60 * 1000;
  const diffMs = endMs - Date.now();
  if (diffMs <= 0) return '72h ended';
  const hours = Math.floor(diffMs / 3600000);
  return `${hours}h left`;
}

const CONTACT_LABELS: Record<ContactMethod, string> = {
  in_app_chat: 'in-app chat',
  safe_call: 'safe call',
  clinic_visit: 'clinic visit',
};

export default function OrganizationPortalPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [activeOrg, setActiveOrg] = useState<VerifiedOrganization | null>(null);

  const [cases, setCases] = useState<ProjectedOrgCase[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [verified, setVerified] = useState<boolean>(true);
  const [gateMessage, setGateMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [chatText, setChatText] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [chatHighlight, setChatHighlight] = useState<boolean>(false);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/org-auth/me', { cache: 'no-store' });
      const data = await res.json();
      setActiveOrg(data.organization || null);
    } catch {
      setActiveOrg(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkAuth();
    const handler = () => checkAuth();
    window.addEventListener('alewlsh-org-auth-changed', handler);
    return () => window.removeEventListener('alewlsh-org-auth-changed', handler);
  }, [checkAuth]);

  const loadOrgCases = useCallback(async (orgId: string, silent = false) => {
    if (!silent) setLoading(true);
    setGateMessage(null);
    try {
      const res = await fetch(`/api/cases?orgId=${encodeURIComponent(orgId)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.status === 401) {
        setActiveOrg(null);
        setCases([]);
        return;
      }
      if (res.status === 403) {
        setVerified(false);
        setGateMessage(
          data.message ||
            'Organizations must be verified before viewing any survivor cases.'
        );
        setCases([]);
        setSelectedCode('');
        return;
      }
      setVerified(true);
      const list = (data.cases || []) as ProjectedOrgCase[];
      setCases(list);
      setSelectedCode((prev) =>
        list.some((c) => c.code === prev) ? prev : list[0]?.code || ''
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrg?.id) {
      loadOrgCases(activeOrg.id);
    } else if (authChecked) {
      setLoading(false);
    }
  }, [activeOrg?.id, authChecked, loadOrgCases]);

  useEffect(() => {
    if (!activeOrg?.id || !verified) return;
    const timer = setInterval(() => {
      loadOrgCases(activeOrg.id, true);
    }, 4000);
    return () => clearInterval(timer);
  }, [activeOrg?.id, verified, loadOrgCases]);

  const activeCase = cases.find((c) => c.code === selectedCode) || null;

  const handleTriage = async (action: 'offer' | 'decline') => {
    if (!activeCase || !activeOrg) return;
    const targetCode = activeCase.code;
    const res = await fetch(`/api/cases/${encodeURIComponent(targetCode)}/offers`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: activeOrg.id, action }),
    });
    if (res.ok) {
      setActionNotice(
        action === 'offer'
          ? `Offer sent on case ${targetCode}. The survivor can now accept and chat with you.`
          : `Case ${targetCode} declined and removed from your inbox.`
      );
      setTimeout(() => setActionNotice(null), 4000);
    }
    await loadOrgCases(activeOrg.id);
  };

  const handleAskQuestionClick = () => {
    setChatHighlight(true);
    chatInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    chatInputRef.current?.focus();
    setTimeout(() => setChatHighlight(false), 1800);
  };

  const handleStatusUpdate = async (status: CaseStatus) => {
    if (!activeCase || !activeOrg) return;
    await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await loadOrgCases(activeOrg.id);
  };

  const handleSendMessage = async (text: string) => {
    if (!activeCase || !activeOrg || !text.trim()) return;
    setSending(true);
    try {
      await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: activeOrg.id,
          senderRole: 'organization',
          body: text.trim(),
        }),
      });
      setChatText('');
      await loadOrgCases(activeOrg.id);
    } finally {
      setSending(false);
    }
  };

  const handleVerifyOrg = async (orgId: string) => {
    const res = await fetch('/api/organizations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId, verified: true }),
    });
    if (res.ok) {
      await checkAuth();
      await loadOrgCases(orgId);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-16 px-4 text-center text-sm text-purple-700 font-semibold">
        Checking organization session...
      </div>
    );
  }

  if (!activeOrg) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-purple-200 shadow-sm text-center flex flex-col items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
            <FaLock className="w-5 h-5" />
          </span>
          <h1 className="text-xl font-bold text-gray-900">
            Organization Login Required
          </h1>
          <p className="text-sm text-gray-600">
            Only signed-in, verified partner organizations can access Org Portal and review survivor summaries.
          </p>
          <Link
            href="/org-login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-md hover:opacity-95"
          >
            <FaSignInAlt className="w-4 h-4" />
            <span>Sign In as Organization</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-10 px-4 sm:px-6">
      <main className="max-w-6xl mx-auto flex flex-col gap-6">
        {/* Top Header with Case Dropdown */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-black text-gray-900">
                Case Inbox
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                  activeOrg.verified
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {activeOrg.verified ? (
                  <>
                    <FaCheckCircle className="w-3 h-3" />
                    <span>{activeOrg.name} · Verified</span>
                  </>
                ) : (
                  <>
                    <FaLock className="w-3 h-3" />
                    <span>{activeOrg.name} · Unverified</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-sm text-gray-600 capitalize">
              {activeOrg.roles.join(' · ')} · Urgent cases first
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {verified && cases.length > 0 && (
              <select
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                aria-label="Select case"
                className="px-3.5 py-2 rounded-xl bg-white border border-purple-200 font-mono text-xs font-bold text-gray-900 shadow-sm"
              >
                {cases.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.urgency.toUpperCase()} ({c.matchingRoles.join(', ')})
                  </option>
                ))}
              </select>
            )}

            <span className="px-3 py-2 rounded-xl bg-white border border-purple-100 text-xs font-bold text-gray-800">
              {cases.length} Case{cases.length === 1 ? '' : 's'}
            </span>

            {activeOrg.verified && (
              <Link
                href="/admin/resources"
                className="px-3.5 py-2 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold hover:bg-purple-200 transition-colors"
              >
                Manage Resources
              </Link>
            )}
          </div>
        </div>

        {/* Verification Gate */}
        {!verified && (
          <section className="bg-white rounded-2xl p-8 border border-rose-200 shadow-sm text-center max-w-xl mx-auto flex flex-col items-center gap-3">
            <span className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center">
              <FaLock className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-bold text-gray-900">
              Verification Required
            </h2>
            <p className="text-xs md:text-sm text-gray-600">
              {gateMessage} <strong>{activeOrg.name}</strong> cannot view cases until verified.
            </p>
            <button
              type="button"
              onClick={() => handleVerifyOrg(activeOrg.id)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              Approve &amp; Verify Organization
            </button>
          </section>
        )}

        {/* Two-Column Case Workspace: Left Triage & Chat | Right AI Summary */}
        {verified && (
          <>
            {loading ? (
              <div className="bg-white rounded-3xl p-8 border border-purple-100 shadow-sm text-sm text-gray-500">
                Loading cases...
              </div>
            ) : !activeCase ? (
              <div className="bg-white rounded-3xl p-8 border border-purple-100 shadow-sm text-sm text-gray-500">
                No cases currently match this verified role.
              </div>
            ) : (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Triage Actions, Identity, Chat, Status */}
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-purple-100 shadow-sm flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-mono text-2xl font-bold text-gray-900">
                        {activeCase.code}
                      </h2>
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
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                        <FaClock className="w-3 h-3" />
                        {format72hLeft(activeCase.incidentTimestamp)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeCase.offer?.status === 'accepted' ? (
                        <span className="px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold">
                          Accepted by Survivor
                        </span>
                      ) : activeCase.offer?.status === 'offered' ? (
                        <span className="px-3.5 py-2 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold">
                          Offer Sent
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTriage('offer')}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
                        >
                          Accept
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleAskQuestionClick}
                        className="px-4 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold hover:bg-purple-100"
                      >
                        Ask Question
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriage('decline')}
                        className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 text-xs font-bold hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                      >
                        Decline
                      </button>
                    </div>
                  </div>

                  {actionNotice && (
                    <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                      {actionNotice}
                    </div>
                  )}

                  {/* Identity & Contact Banner */}
                  <div className="px-4 py-3 rounded-2xl bg-purple-50/80 border border-purple-100 flex items-center gap-2.5 text-xs md:text-sm text-gray-800">
                    <FaEyeSlash className="w-4 h-4 text-purple-700 shrink-0" />
                    <span>
                      <strong>{activeCase.identityLabel}</strong> · Contact via{' '}
                      {CONTACT_LABELS[activeCase.contactMethod]}
                      {activeCase.revealedContact
                        ? ` (${activeCase.revealedContact})`
                        : ''}
                    </span>
                  </div>

                  {/* Anonymous Chat */}
                  <div
                    className={`p-4 rounded-2xl bg-gray-50/80 border flex flex-col gap-3 transition-all ${
                      chatHighlight
                        ? 'border-purple-600 ring-2 ring-purple-200'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Anonymous Chat · {activeCase.code}
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    </div>

                    <div className="flex flex-col gap-2 min-h-[180px] max-h-60 overflow-y-auto py-1">
                      {activeCase.messages.length === 0 ? (
                        <p className="text-xs text-gray-500 my-auto text-center">
                          Tap a suggested question on the right or write below to message anonymously.
                        </p>
                      ) : (
                        activeCase.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`max-w-md px-3.5 py-2.5 rounded-2xl text-xs md:text-sm ${
                              m.senderRole === 'organization'
                                ? 'self-end bg-purple-100 text-gray-900'
                                : 'self-start bg-white border border-gray-200 text-gray-900'
                            }`}
                          >
                            <p>{m.body}</p>
                            <span className="text-[10px] text-gray-500 block mt-1">
                              {m.senderLabel}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage(chatText);
                      }}
                      className="flex items-center gap-2 pt-2 border-t border-gray-200"
                    >
                      <input
                        ref={chatInputRef}
                        type="text"
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        placeholder="Write to survivor anonymously..."
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-purple-200 text-xs md:text-sm text-gray-900 focus:outline-none focus:border-purple-500"
                      />
                      <button
                        type="submit"
                        disabled={sending || !chatText.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                      >
                        <span>Send</span>
                        <FaPaperPlane className="w-3 h-3" />
                      </button>
                    </form>
                  </div>

                  {/* Status Update Buttons */}
                  <div className="pt-3 border-t border-purple-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-600">
                      Update status:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { status: 'contact_made', label: 'Contact made' },
                          { status: 'service_given', label: 'Service given' },
                          { status: 'closed', label: 'Closed' },
                        ] as { status: CaseStatus; label: string }[]
                      ).map((btn) => (
                        <button
                          key={btn.status}
                          type="button"
                          onClick={() => handleStatusUpdate(btn.status)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                            activeCase.status === btn.status
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : 'bg-purple-50 border border-purple-200 text-gray-800 hover:border-purple-400'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: AI Summary & Suggested Questions */}
                <aside className="lg:col-span-5 flex flex-col gap-5">
                  <div className="bg-white rounded-3xl p-6 border border-purple-200 shadow-sm flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2 border-b border-purple-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                          <FaMagic className="w-4 h-4" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-gray-900">
                            AI Summary
                          </h3>
                          <p className="text-[11px] text-gray-500">
                            Role-filtered &amp; privacy-redacted
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-gray-600 bg-purple-50 px-2.5 py-1 rounded-full">
                        {activeCase.evidenceCount} proof file
                        {activeCase.evidenceCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    <p className="text-sm text-gray-800 leading-relaxed bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                      {activeCase.roleSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-gray-500 mr-1">
                        Area &amp; roles:
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                        {activeCase.area}
                      </span>
                      {activeCase.matchingRoles.map((r) => (
                        <span
                          key={r}
                          className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold capitalize"
                        >
                          {r}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-purple-100 flex flex-col gap-2.5">
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Suggested questions (tap to send)
                      </span>
                      <div className="flex flex-col gap-2">
                        {activeCase.suggestedQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSendMessage(q)}
                            className="text-left px-3.5 py-2 rounded-xl bg-purple-50/70 border border-purple-200 text-xs text-gray-800 hover:border-purple-600 hover:bg-purple-100 transition-colors"
                          >
                            &ldquo;{q}&rdquo;
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </aside>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
