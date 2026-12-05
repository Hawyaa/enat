'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  FaCheckCircle,
  FaLock,
  FaPaperPlane,
  FaSignInAlt,
  FaFileAlt,
  FaComments,
  FaClipboardList,
  FaCalendarAlt,
  FaEyeSlash,
} from 'react-icons/fa';
import {
  CaseMessage,
  CaseOffer,
  CaseStatus,
  ContactMethod,
  IncidentTimeframe,
  RevealLevel,
  ScheduledInterview,
  SupportRole,
  UrgencyLevel,
  VerifiedOrganization,
  WrittenInterview,
} from '@/lib/caseTypes';
import CaseInterviewsOrgPanel from '@/app/components/CaseInterviewsOrgPanel';
import { useLanguage } from '@/contexts/LanguageContext';

type OrgTab = 'summary' | 'chat' | 'written' | 'scheduled';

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
  writtenInterviews?: WrittenInterview[];
  scheduledInterviews?: ScheduledInterview[];
  createdAt: string;
  updatedAt: string;
}

const CONTACT_LABELS: Record<ContactMethod, string> = {
  in_app_chat: 'In-app chat',
  safe_call: 'Safe phone call',
  clinic_visit: 'Center visit',
};

export default function OrganizationPortalPage() {
  const { t } = useLanguage();
  const [authChecked, setAuthChecked] = useState(false);
  const [activeOrg, setActiveOrg] = useState<VerifiedOrganization | null>(null);

  const [cases, setCases] = useState<ProjectedOrgCase[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [activeTab, setActiveTab] = useState<OrgTab>('summary');
  const [verified, setVerified] = useState<boolean>(true);
  const [gateMessage, setGateMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [chatText, setChatText] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
            'Your organization must be verified before viewing cases.'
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

  const flashNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleTriage = async (action: 'offer' | 'decline') => {
    if (!activeCase || !activeOrg) return;
    setErrorMsg(null);
    const targetCode = activeCase.code;
    const res = await fetch(`/api/cases/${encodeURIComponent(targetCode)}/offers`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: activeOrg.id, action }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error || 'Action failed. Please try again.');
      return;
    }
    flashNotice(
      action === 'offer'
        ? `Help offer sent on case ${targetCode}.`
        : `Case ${targetCode} removed from your inbox.`
    );
    await loadOrgCases(activeOrg.id);
  };

  const handleStatusUpdate = async (status: CaseStatus) => {
    if (!activeCase || !activeOrg) return;
    setErrorMsg(null);
    const res = await fetch(`/api/cases/${encodeURIComponent(activeCase.code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setErrorMsg('Could not update case status.');
      return;
    }
    flashNotice('Case progress updated.');
    await loadOrgCases(activeOrg.id);
  };

  const handleSendMessage = async (text: string) => {
    if (!activeCase || !activeOrg || !text.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(activeCase.code)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orgId: activeOrg.id,
            senderRole: 'organization',
            body: text.trim(),
          }),
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErrorMsg(d.error || 'Could not send message.');
        return;
      }
      setChatText('');
      setActiveTab('chat');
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
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/50 to-white py-16 px-4 text-center text-sm text-purple-700 font-semibold">
        Checking organization login...
      </div>
    );
  }

  if (!activeOrg) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/50 to-white py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-purple-200 shadow-sm text-center flex flex-col items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
            <FaLock className="w-5 h-5" />
          </span>
          <h1 className="text-xl font-bold text-gray-900">
            {t('org_portal_extra.login_required_title')}
          </h1>
          <p className="text-sm text-gray-600">
            {t('org_portal_extra.login_required_desc')}
          </p>
          <Link
            href="/org-login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-md hover:opacity-95"
          >
            <FaSignInAlt className="w-4 h-4" />
            <span>{t('org_portal_extra.sign_in')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const writtenList = activeCase?.writtenInterviews || [];
  const scheduledList = activeCase?.scheduledInterviews || [];
  const writtenReadyCount = writtenList.filter((w) => w.status === 'answered').length;
  const scheduledConfirmedCount = scheduledList.filter(
    (s) => s.status === 'confirmed'
  ).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/50 to-white py-10 px-4">
      <main className="max-w-3xl mx-auto flex flex-col gap-5">
        {/* Clean Top Header */}
        <header className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-gray-900">
                {activeOrg.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  activeOrg.verified
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {activeOrg.verified ? (
                  <>
                    <FaCheckCircle className="w-3 h-3" />
                    <span>{t('org_portal_extra.verified_badge')}</span>
                  </>
                ) : (
                  <>
                    <FaLock className="w-3 h-3" />
                    <span>{t('org_portal_extra.unverified_badge')}</span>
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {cases.length}{' '}
              {cases.length === 1
                ? t('org_portal_extra.active_cases_one')
                : t('org_portal_extra.active_cases_many')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {verified && cases.length > 0 && (
              <select
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                aria-label={t('org_portal_extra.choose_case')}
                className="px-3.5 py-2 rounded-xl bg-purple-50 border border-purple-200 font-mono text-xs font-bold text-gray-900"
              >
                {cases.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.urgency === 'urgent' ? t('org_portal_extra.urgent') : t('org_portal_extra.standard')}
                  </option>
                ))}
              </select>
            )}

            {activeOrg.verified && (
              <Link
                href="/admin/resources"
                className="px-3.5 py-2 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold hover:bg-purple-200"
              >
                {t('org_portal.manage_resources')}
              </Link>
            )}
          </div>
        </header>

        {/* Verification Gate */}
        {!verified && (
          <section className="bg-white rounded-2xl p-8 border border-rose-200 shadow-sm text-center flex flex-col items-center gap-3">
            <FaLock className="w-6 h-6 text-rose-600" />
            <h2 className="text-base font-bold text-gray-900">
              {t('org_portal_extra.verification_needed')}
            </h2>
            <p className="text-xs text-gray-600 max-w-md">
              {gateMessage} <strong>{activeOrg.name}</strong>
            </p>
            <button
              type="button"
              onClick={() => handleVerifyOrg(activeOrg.id)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              {t('org_portal_extra.verify_org_btn')}
            </button>
          </section>
        )}

        {verified && loading && (
          <div className="bg-white rounded-2xl p-8 border border-purple-100 text-center text-sm text-gray-500">
            {t('org_portal_extra.loading_cases')}
          </div>
        )}

        {verified && !loading && !activeCase && (
          <div className="bg-white rounded-2xl p-8 border border-purple-100 text-center text-sm text-gray-600">
            {t('org_portal_extra.no_cases')}
          </div>
        )}

        {verified && !loading && activeCase && (
          <>
            {/* Selected Case Quick Header + Main Action */}
            <section className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-2xl font-bold text-gray-900">
                    {activeCase.code}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                      activeCase.urgency === 'urgent'
                        ? 'bg-rose-100 text-rose-800'
                        : activeCase.urgency === 'rising'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {activeCase.urgency === 'urgent'
                      ? t('report.urgency_urgent')
                      : activeCase.urgency === 'rising'
                      ? t('report.urgency_rising')
                      : t('report.urgency_stable')}
                  </span>
                </div>
                <p className="text-xs text-gray-600 flex items-center gap-1.5">
                  <FaEyeSlash className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                  <span>
                    {activeCase.identityLabel} ·{' '}
                    {activeCase.contactMethod === 'in_app_chat'
                      ? t('org_portal_extra.contact_in_app')
                      : activeCase.contactMethod === 'safe_call'
                      ? t('org_portal_extra.contact_safe_call')
                      : t('org_portal_extra.contact_visit')}
                    {activeCase.revealedContact ? ` (${activeCase.revealedContact})` : ''}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeCase.offer?.status === 'accepted' ? (
                  <span className="px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold">
                    {t('org_portal_extra.reporter_connected')}
                  </span>
                ) : activeCase.offer?.status === 'offered' ? (
                  <span className="px-3.5 py-2 rounded-xl bg-purple-100 text-purple-900 text-xs font-bold">
                    {t('org_portal_extra.offer_sent_waiting')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTriage('offer')}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
                  >
                    {t('org_portal_extra.offer_help_btn')}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleTriage('decline')}
                  className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 text-xs font-bold hover:bg-rose-50 hover:text-rose-700"
                >
                  {t('org_portal_extra.decline_btn')}
                </button>
              </div>
            </section>

            {actionNotice && (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                {actionNotice}
              </div>
            )}
            {errorMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {errorMsg}
              </div>
            )}

            {/* Simple 4-Tab Bar */}
            <nav
              aria-label="Organization workspace tabs"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-2 rounded-2xl border border-purple-100 shadow-sm"
            >
              {(
                [
                  { id: 'summary', label: t('org_portal.tab_summary'), icon: FaFileAlt },
                  {
                    id: 'chat',
                    label: `${t('org_portal.tab_chat')}${activeCase.messages.length ? ` (${activeCase.messages.length})` : ''}`,
                    icon: FaComments,
                  },
                  {
                    id: 'written',
                    label: `${t('org_portal.tab_qa')}${writtenList.length ? ` (${writtenList.length})` : ''}`,
                    icon: FaClipboardList,
                    badge: writtenReadyCount,
                  },
                  {
                    id: 'scheduled',
                    label: `${t('org_portal.tab_meetings')}${scheduledList.length ? ` (${scheduledList.length})` : ''}`,
                    icon: FaCalendarAlt,
                    badge: scheduledConfirmedCount,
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
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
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

            {/* TAB 1: Simple AI Summary, Needed Help, & Progress */}
            {activeTab === 'summary' && (
              <section className="space-y-4">
                <div className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-900">
                      {t('org_portal_extra.what_reporter_needs')}
                    </h3>
                    <span className="text-xs font-semibold text-purple-800 bg-purple-50 px-3 py-1 rounded-full">
                      {activeCase.evidenceCount === 1
                        ? t('org_portal_extra.proof_files_one')
                        : `${activeCase.evidenceCount} ${t('org_portal_extra.proof_files_many')}`}
                    </span>
                  </div>

                  <p className="text-sm text-gray-800 leading-relaxed bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                    {activeCase.roleSummary}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-500 mr-1">
                      {t('org_portal_extra.area_support_type')}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                      {activeCase.area}
                    </span>
                    {activeCase.matchingRoles.map((r) => (
                      <span
                        key={r}
                        className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold"
                      >
                        {t(`report.role_${r}`)}
                      </span>
                    ))}
                  </div>

                  {activeCase.suggestedQuestions.length > 0 && (
                    <div className="pt-3 border-t border-purple-100 space-y-2">
                      <span className="text-xs font-bold text-gray-700 block">
                        {t('org_portal_extra.quick_questions')}
                      </span>
                      <div className="flex flex-col gap-2">
                        {activeCase.suggestedQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSendMessage(q)}
                            className="text-left px-3.5 py-2 rounded-xl bg-purple-50/70 border border-purple-200 text-xs text-gray-800 hover:border-purple-600 hover:bg-purple-100"
                          >
                            &ldquo;{q}&rdquo;
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Simple Progress Buttons */}
                <div className="bg-white rounded-2xl p-5 border border-purple-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-gray-700">
                    {t('org_portal_extra.update_progress')}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { status: 'contact_made', label: t('org_portal_extra.status_contacted') },
                        { status: 'service_given', label: t('org_portal_extra.status_help_given') },
                        { status: 'closed', label: t('org_portal_extra.status_close_case') },
                      ] as { status: CaseStatus; label: string }[]
                    ).map((btn) => (
                      <button
                        key={btn.status}
                        type="button"
                        onClick={() => handleStatusUpdate(btn.status)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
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
              </section>
            )}

            {/* TAB 2: Simple Anonymous Chat */}
            {activeTab === 'chat' && (
              <section className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">
                      {t('org_portal_extra.private_chat_title')}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {t('org_portal_extra.private_chat_subtitle')}
                    </p>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>

                <div className="flex flex-col gap-2 min-h-[220px] max-h-[340px] overflow-y-auto p-3 rounded-2xl bg-purple-50/30 border border-purple-100">
                  {activeCase.messages.length === 0 ? (
                    <p className="text-xs text-gray-500 my-auto text-center">
                      {t('org_portal_extra.chat_empty')}
                    </p>
                  ) : (
                    activeCase.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm ${
                          m.senderRole === 'organization'
                            ? 'self-end bg-purple-600 text-white'
                            : 'self-start bg-white border border-purple-100 text-gray-900'
                        }`}
                      >
                        <p>{m.body}</p>
                        <span
                          className={`text-[10px] block mt-1 ${
                            m.senderRole === 'organization'
                              ? 'text-purple-100'
                              : 'text-gray-500'
                          }`}
                        >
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
                  className="flex items-center gap-2"
                >
                  <input
                    ref={chatInputRef}
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={t('org_portal.chat_placeholder')}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !chatText.trim()}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                  >
                    <span>{t('org_portal.send_btn')}</span>
                    <FaPaperPlane className="w-3 h-3" />
                  </button>
                </form>
              </section>
            )}

            {/* TAB 3: Method A — Written Questions */}
            {activeTab === 'written' && (
              <CaseInterviewsOrgPanel
                mode="written"
                caseCode={activeCase.code}
                orgId={activeOrg.id}
                suggestedQuestions={activeCase.suggestedQuestions}
                missingDetails={activeCase.missingDetails}
                writtenInterviews={writtenList}
                scheduledInterviews={scheduledList}
                onCaseUpdated={async () => {
                  await loadOrgCases(activeOrg.id);
                }}
                onOpenChat={() => setActiveTab('chat')}
              />
            )}

            {/* TAB 4: Method B — Scheduled Meetings */}
            {activeTab === 'scheduled' && (
              <CaseInterviewsOrgPanel
                mode="scheduled"
                caseCode={activeCase.code}
                orgId={activeOrg.id}
                suggestedQuestions={activeCase.suggestedQuestions}
                missingDetails={activeCase.missingDetails}
                writtenInterviews={writtenList}
                scheduledInterviews={scheduledList}
                onCaseUpdated={async () => {
                  await loadOrgCases(activeOrg.id);
                }}
                onOpenChat={() => {
                  setActiveTab('chat');
                  setTimeout(() => chatInputRef.current?.focus(), 100);
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
