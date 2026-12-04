'use client';

import { useState } from 'react';
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaClipboardList,
  FaPlus,
  FaTrash,
  FaFileSignature,
  FaShieldAlt,
} from 'react-icons/fa';
import {
  InterviewChannel,
  ScheduledInterview,
  WrittenInterview,
} from '@/lib/caseTypes';

interface CaseInterviewsOrgPanelProps {
  caseCode: string;
  orgId: string;
  suggestedQuestions: string[];
  missingDetails: string[];
  writtenInterviews: WrittenInterview[];
  scheduledInterviews: ScheduledInterview[];
  onCaseUpdated: () => Promise<void>;
  onOpenChat?: () => void;
  mode?: 'written' | 'scheduled';
}

const CHANNEL_LABELS: Record<InterviewChannel, string> = {
  in_app_voice_chat: 'In-app anonymous voice/chat',
  safe_phone_call: 'Safe callback phone call',
  in_person_clinic: 'In-person center appointment',
};

export default function CaseInterviewsOrgPanel({
  caseCode,
  orgId,
  suggestedQuestions,
  missingDetails,
  writtenInterviews,
  scheduledInterviews,
  onCaseUpdated,
  onOpenChat,
  mode,
}: CaseInterviewsOrgPanelProps) {
  const [activeTab, setActiveTab] = useState<'written' | 'scheduled'>(
    mode || 'written'
  );
  const displayMode = mode || activeTab;
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Method A: Request Additional Information state
  const [writtenTitle, setWrittenTitle] = useState('Additional Information Request');
  const [writtenIntro, setWrittenIntro] = useState('');
  const [questions, setQuestions] = useState<string[]>([
    'What support feels most urgent for you right now?',
  ]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Method B: Scheduled Interview Invite state
  const [invitePurpose, setInvitePurpose] = useState('');
  const [inviteChannel, setInviteChannel] =
    useState<InterviewChannel>('in_app_voice_chat');
  const [slotLabels, setSlotLabels] = useState<string[]>([
    'Tomorrow · 10:00 AM',
    'Tomorrow · 2:30 PM',
  ]);
  const [outcomeDrafts, setOutcomeDrafts] = useState<Record<string, string>>({});
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});

  const callInterviewApi = async (
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setSubmitting(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(caseCode)}/interviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orgId, ...payload }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save interview update.');
      await onCaseUpdated();
      setNotice(successMsg);
      return true;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateWrittenRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = questions.map((q) => q.trim()).filter(Boolean);
    if (clean.length === 0) return;

    const ok = await callInterviewApi(
      {
        action: 'create_written_request',
        title: writtenTitle,
        introNote: writtenIntro,
        questions: clean,
      },
      `Anonymous written interview sent under case ${caseCode}.`
    );
    if (ok) {
      setWrittenIntro('');
      setQuestions(['']);
    }
  };

  const handleMarkReviewed = async (interviewId: string) => {
    await callInterviewApi(
      {
        action: 'review_written_interview',
        interviewId,
        reviewNote: reviewNotes[interviewId] || '',
      },
      'Written interview responses marked as reviewed.'
    );
  };

  const handleSendScheduleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlots = slotLabels.map((s) => s.trim()).filter(Boolean);
    if (!invitePurpose.trim() || cleanSlots.length === 0) return;

    const ok = await callInterviewApi(
      {
        action: 'send_schedule_invite',
        purpose: invitePurpose.trim(),
        channel: inviteChannel,
        slotLabels: cleanSlots,
      },
      `Interview invitation sent for case ${caseCode}. Waiting for reporter time selection.`
    );
    if (ok) {
      setInvitePurpose('');
    }
  };

  const handleCompleteInterview = async (interviewId: string) => {
    const outcomeSummary = (outcomeDrafts[interviewId] || '').trim();
    const investigatorNotes = (notesDrafts[interviewId] || '').trim();
    if (!outcomeSummary) {
      setErrorMsg('Please enter an outcome summary before saving.');
      return;
    }

    await callInterviewApi(
      {
        action: 'complete_scheduled_interview',
        interviewId,
        outcomeSummary,
        investigatorNotes,
      },
      `Interview notes & outcome stored under case ${caseCode}.`
    );
  };

  const addQuestionPrompt = (text: string) => {
    setQuestions((prev) => {
      const nonEmpty = prev.filter((p) => p.trim().length > 0);
      if (nonEmpty.includes(text)) return prev;
      return [...nonEmpty, text];
    });
  };

  return (
    <div className="bg-white rounded-3xl p-5 md:p-6 border border-purple-200 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-gray-900">
            {displayMode === 'written'
              ? `Written Questions · ${caseCode}`
              : `Scheduled Meetings · ${caseCode}`}
          </h3>
          <p className="text-xs text-gray-500">
            Saved safely under this case code
          </p>
        </div>

        {!mode && (
          <div className="inline-flex rounded-xl bg-purple-50 p-1 border border-purple-100">
            <button
              type="button"
              onClick={() => setActiveTab('written')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'written'
                  ? 'bg-white text-purple-800 shadow-sm'
                  : 'text-gray-600 hover:text-purple-800'
              }`}
            >
              <FaClipboardList className="w-3.5 h-3.5" />
              <span>Written ({writtenInterviews.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scheduled')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'scheduled'
                  ? 'bg-white text-purple-800 shadow-sm'
                  : 'text-gray-600 hover:text-purple-800'
              }`}
            >
              <FaCalendarAlt className="w-3.5 h-3.5" />
              <span>Meetings ({scheduledInterviews.length})</span>
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {displayMode === 'written' ? (
        <div className="space-y-5">
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
            <FaShieldAlt className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>Method A (Recommended first step):</strong> Safest, fully
              anonymous written follow-up Q&amp;A stored under {caseCode}.
            </span>
          </div>

          {/* Request additional information */}
          <form
            onSubmit={handleCreateWrittenRequest}
            className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3"
          >
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Request Additional Information
            </h4>

            <input
              type="text"
              value={writtenTitle}
              onChange={(e) => setWrittenTitle(e.target.value)}
              placeholder="Request title (e.g. Safety & Legal Intake Follow-up)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
            />

            <input
              type="text"
              value={writtenIntro}
              onChange={(e) => setWrittenIntro(e.target.value)}
              placeholder="Optional note to reporter (e.g. Answer only what feels safe)"
              className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
            />

            {(missingDetails.length > 0 || suggestedQuestions.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-purple-900">
                  Quick add:
                </span>
                {suggestedQuestions.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => addQuestionPrompt(q)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-purple-200 text-purple-800 hover:bg-purple-100"
                  >
                    + {q.slice(0, 42)}
                    {q.length > 42 ? '...' : ''}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {questions.map((q, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-purple-700 w-5">
                    Q{idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={q}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder="Write an anonymous follow-up question..."
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                  />
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove question"
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <FaTrash className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setQuestions((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline"
              >
                <FaPlus className="w-3 h-3" />
                <span>Add another question</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Send Written Request'}
              </button>
            </div>
          </form>

          {/* Stored Written Interviews */}
          <div className="space-y-3">
            {writtenInterviews.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">
                No written interview requests sent on this case yet.
              </p>
            ) : (
              writtenInterviews.map((wi) => (
                <div
                  key={wi.id}
                  className="p-4 rounded-2xl border border-purple-100 bg-gray-50/70 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-sm text-gray-900">{wi.title}</strong>
                      <p className="text-[11px] text-gray-500">
                        Sent {new Date(wi.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        wi.status === 'reviewed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : wi.status === 'answered'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {wi.status === 'awaiting_reporter'
                        ? 'Awaiting reporter answers'
                        : wi.status === 'answered'
                        ? 'Responses ready for review'
                        : 'Reviewed'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {wi.items.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-white border border-purple-100 text-xs space-y-1"
                      >
                        <p className="font-semibold text-gray-900">
                          {idx + 1}. {item.question}
                        </p>
                        {item.answer ? (
                          <p className="text-purple-950 bg-purple-50/70 p-2 rounded-lg">
                            <strong>Reporter answer:</strong> {item.answer}
                          </p>
                        ) : (
                          <p className="text-gray-400 italic">Not answered yet</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {wi.status === 'answered' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={reviewNotes[wi.id] || ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({
                            ...prev,
                            [wi.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional review confirmation note for reporter..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleMarkReviewed(wi.id)}
                        disabled={submitting}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <FaCheckCircle className="w-3.5 h-3.5" />
                        <span>Mark Reviewed</span>
                      </button>
                    </div>
                  )}

                  {wi.status === 'reviewed' && wi.reviewNote && (
                    <p className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl">
                      <strong>Review note:</strong> {wi.reviewNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Send Interview Invitation */}
          <form
            onSubmit={handleSendScheduleInvite}
            className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3"
          >
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
              Send Direct Interview Invitation (Method B)
            </h4>

            <input
              type="text"
              value={invitePurpose}
              onChange={(e) => setInvitePurpose(e.target.value)}
              placeholder="Interview purpose (e.g. Safe shelter placement & legal intake)"
              required
              className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
            />

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-gray-600">
                Channel
              </span>
              <select
                value={inviteChannel}
                onChange={(e) =>
                  setInviteChannel(e.target.value as InterviewChannel)
                }
                className="px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
              >
                <option value="in_app_voice_chat">
                  In-app anonymous voice/chat
                </option>
                <option value="safe_phone_call">Safe callback phone call</option>
                <option value="in_person_clinic">
                  In-person center appointment
                </option>
              </select>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-semibold text-gray-600 block">
                Offered available time slots (reporter selects one)
              </span>
              {slotLabels.map((slot, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={slot}
                    onChange={(e) =>
                      setSlotLabels((prev) =>
                        prev.map((s, i) => (i === idx ? e.target.value : s))
                      )
                    }
                    placeholder="e.g. Mon Dec 7 · 10:00 AM"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                  />
                  {slotLabels.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSlotLabels((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove slot"
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <FaTrash className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSlotLabels((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline"
              >
                <FaPlus className="w-3 h-3" />
                <span>Add time slot</span>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Sending Invite...' : 'Send Interview Invitation'}
              </button>
            </div>
          </form>

          {/* Scheduled Interviews List */}
          <div className="space-y-3">
            {scheduledInterviews.length === 0 ? (
              <p className="text-xs text-gray-500 text-center py-4">
                No scheduled interview invitations sent yet.
              </p>
            ) : (
              scheduledInterviews.map((si) => (
                <div
                  key={si.id}
                  className="p-4 rounded-2xl border border-purple-100 bg-gray-50/70 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-sm text-gray-900">
                        {si.purpose}
                      </strong>
                      <p className="text-[11px] text-gray-600">
                        {CHANNEL_LABELS[si.channel]}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        si.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : si.status === 'confirmed'
                          ? 'bg-purple-100 text-purple-800'
                          : si.status === 'declined'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {si.status === 'invited'
                        ? 'Invitation sent'
                        : si.status === 'confirmed'
                        ? 'Confirmed'
                        : si.status === 'declined'
                        ? 'Declined by reporter'
                        : 'Completed'}
                    </span>
                  </div>

                  {si.selectedSlot && (
                    <div className="p-2.5 rounded-xl bg-purple-100/70 text-xs text-purple-950 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Appointment:</strong> {si.selectedSlot.label}
                      </span>
                      {si.confirmationCode && (
                        <span className="font-mono font-bold">
                          {si.confirmationCode}
                        </span>
                      )}
                    </div>
                  )}

                  {si.reporterNote && (
                    <p className="text-xs text-gray-700 bg-white p-2 rounded-lg border border-gray-200">
                      <strong>Reporter note:</strong> {si.reporterNote}
                    </p>
                  )}

                  {si.status === 'confirmed' && (
                    <div className="p-3 rounded-xl bg-white border border-purple-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
                          <FaFileSignature className="w-3.5 h-3.5 text-purple-700" />
                          <span>Conduct Interview &amp; Record Outcome</span>
                        </div>
                        {onOpenChat && (
                          <button
                            type="button"
                            onClick={onOpenChat}
                            className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800 text-[11px] font-bold hover:bg-purple-200"
                          >
                            Open Case Chat →
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={outcomeDrafts[si.id] || ''}
                        onChange={(e) =>
                          setOutcomeDrafts((prev) => ({
                            ...prev,
                            [si.id]: e.target.value,
                          }))
                        }
                        placeholder="Outcome summary (e.g. Safe housing arranged; legal referral confirmed)"
                        className="w-full px-3 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                      />
                      <textarea
                        rows={2}
                        value={notesDrafts[si.id] || ''}
                        onChange={(e) =>
                          setNotesDrafts((prev) => ({
                            ...prev,
                            [si.id]: e.target.value,
                          }))
                        }
                        placeholder="Investigator interview notes (stored under case code)..."
                        className="w-full p-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleCompleteInterview(si.id)}
                        disabled={submitting}
                        className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Save Notes &amp; Complete Interview
                      </button>
                    </div>
                  )}

                  {si.status === 'completed' && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                      <p>
                        <strong>Outcome:</strong> {si.outcomeSummary}
                      </p>
                      {si.investigatorNotes && (
                        <p>
                          <strong>Investigator Notes:</strong> {si.investigatorNotes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
