'use client';

import { useState } from 'react';
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaClipboardList,
  FaPaperPlane,
  FaTimesCircle,
} from 'react-icons/fa';
import { InterviewChannel, SupportCase } from '@/lib/caseTypes';

interface CaseInterviewsReporterPanelProps {
  caseData: SupportCase;
  onCaseUpdated: (updated: SupportCase) => void;
}

const CHANNEL_LABELS: Record<InterviewChannel, string> = {
  in_app_voice_chat: 'In-app anonymous chat / voice',
  safe_phone_call: 'Safe phone call',
  in_person_clinic: 'In-person center appointment',
};

export default function CaseInterviewsReporterPanel({
  caseData,
  onCaseUpdated,
}: CaseInterviewsReporterPanelProps) {
  const writtenList = caseData.writtenInterviews || [];
  const scheduledList = caseData.scheduledInterviews || [];

  const [answersDraft, setAnswersDraft] = useState<
    Record<string, Record<string, string>>
  >({});
  const [selectedSlots, setSelectedSlots] = useState<Record<string, string>>({});
  const [reporterNotes, setReporterNotes] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (writtenList.length === 0 && scheduledList.length === 0) {
    return null;
  }

  const handleSubmitWrittenAnswers = async (
    interviewId: string,
    itemIds: string[]
  ) => {
    const perItem = answersDraft[interviewId] || {};
    const answers = itemIds
      .map((itemId) => ({ itemId, answer: (perItem[itemId] || '').trim() }))
      .filter((a) => a.answer.length > 0);

    if (answers.length === 0) {
      setErrorMsg('Please write at least one response before submitting.');
      return;
    }

    setSubmittingId(interviewId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(caseData.code)}/interviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'answer_written_interview',
            interviewId,
            answers,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit responses');
      if (data.case) onCaseUpdated(data.case);
      setFeedback('Your anonymous responses were saved under your case code.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleRespondInvite = async (
    interviewId: string,
    decision: 'confirm' | 'decline'
  ) => {
    const slotId = selectedSlots[interviewId];
    if (decision === 'confirm' && !slotId) {
      setErrorMsg('Please pick an available time slot first.');
      return;
    }

    setSubmittingId(interviewId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/cases/${encodeURIComponent(caseData.code)}/interviews`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'respond_schedule_invite',
            interviewId,
            decision,
            slotId,
            reporterNote: reporterNotes[interviewId] || '',
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update invitation');
      if (data.case) onCaseUpdated(data.case);
      setFeedback(
        decision === 'confirm'
          ? 'Appointment confirmed! Saved under your case number.'
          : 'You declined this live interview. You can still message anonymously anytime.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to respond.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section className="space-y-4">
      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Method A: Written Interview Requests */}
      {writtenList.length > 0 && (
        <article className="bg-white rounded-2xl p-5 border border-purple-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-purple-100 pb-2.5">
            <div className="flex items-center gap-2">
              <FaClipboardList className="w-4 h-4 text-purple-700" />
              <h2 className="text-base font-bold text-gray-900">
                Anonymous Written Follow-up Questions ({writtenList.length})
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700">
              Identity stays anonymous
            </span>
          </div>

          <div className="space-y-4">
            {writtenList.map((wi) => (
              <div
                key={wi.id}
                className="p-4 rounded-xl bg-purple-50/40 border border-purple-100 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-gray-900">{wi.title}</strong>
                    <p className="text-xs text-gray-600">{wi.orgName}</p>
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
                      ? 'Information requested'
                      : wi.status === 'answered'
                      ? 'Submitted · Under review'
                      : 'Reviewed by investigator'}
                  </span>
                </div>

                {wi.introNote && (
                  <p className="text-xs text-gray-600">{wi.introNote}</p>
                )}

                <div className="space-y-3">
                  {wi.items.map((item, idx) => (
                    <div key={item.id} className="space-y-1.5">
                      <label className="block text-xs font-semibold text-gray-900">
                        {idx + 1}. {item.question}
                      </label>
                      {wi.status === 'awaiting_reporter' ? (
                        <textarea
                          rows={2}
                          value={answersDraft[wi.id]?.[item.id] || ''}
                          onChange={(e) =>
                            setAnswersDraft((prev) => ({
                              ...prev,
                              [wi.id]: {
                                ...(prev[wi.id] || {}),
                                [item.id]: e.target.value,
                              },
                            }))
                          }
                          placeholder="Write your anonymous response (or leave blank if you prefer not to answer)..."
                          className="w-full p-2.5 rounded-xl bg-white border border-purple-200 text-xs text-gray-900 focus:outline-none focus:border-purple-500"
                        />
                      ) : (
                        <p className="text-xs text-gray-800 bg-white p-2.5 rounded-xl border border-purple-100">
                          {item.answer || (
                            <span className="text-gray-400 italic">Skipped</span>
                          )}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {wi.status === 'awaiting_reporter' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={submittingId === wi.id}
                      onClick={() =>
                        handleSubmitWrittenAnswers(
                          wi.id,
                          wi.items.map((i) => i.id)
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold disabled:opacity-50"
                    >
                      <FaPaperPlane className="w-3 h-3" />
                      <span>
                        {submittingId === wi.id
                          ? 'Submitting...'
                          : 'Submit Anonymous Answers'}
                      </span>
                    </button>
                  </div>
                )}

                {wi.status === 'reviewed' && wi.reviewNote && (
                  <p className="text-xs text-emerald-900 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                    <strong>Investigator follow-up:</strong> {wi.reviewNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </article>
      )}

      {/* Method B: Scheduled Interview Invitations */}
      {scheduledList.length > 0 && (
        <article className="bg-white rounded-2xl p-5 border border-purple-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-purple-100 pb-2.5">
            <FaCalendarCheck className="w-4 h-4 text-purple-700" />
            <h2 className="text-base font-bold text-gray-900">
              Scheduled Interview Invitations ({scheduledList.length})
            </h2>
          </div>

          <div className="space-y-4">
            {scheduledList.map((si) => (
              <div
                key={si.id}
                className="p-4 rounded-xl bg-purple-50/40 border border-purple-100 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-sm text-gray-900">{si.purpose}</strong>
                    <p className="text-xs text-gray-600">
                      {si.orgName} · {CHANNEL_LABELS[si.channel]}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      si.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : si.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-900'
                        : si.status === 'declined'
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {si.status === 'invited'
                      ? 'Choose time or decline'
                      : si.status === 'confirmed'
                      ? 'Confirmed'
                      : si.status === 'declined'
                      ? 'Declined'
                      : 'Completed'}
                  </span>
                </div>

                {si.status === 'invited' && (
                  <div className="space-y-2.5">
                    <span className="text-xs font-semibold text-gray-800 block">
                      Do you want to participate? Pick an available time:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {si.offeredSlots.map((slot) => {
                        const active = selectedSlots[si.id] === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() =>
                              setSelectedSlots((prev) => ({
                                ...prev,
                                [si.id]: slot.id,
                              }))
                            }
                            className={`px-3 py-2 rounded-xl border text-xs font-bold text-left transition-colors ${
                              active
                                ? 'bg-purple-600 text-white border-purple-600'
                                : 'bg-white text-gray-800 border-purple-200 hover:border-purple-500'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      value={reporterNotes[si.id] || ''}
                      onChange={(e) =>
                        setReporterNotes((prev) => ({
                          ...prev,
                          [si.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional note (e.g. Call only during afternoon, or keep in-app only)"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-gray-900"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={submittingId === si.id || !selectedSlots[si.id]}
                        onClick={() => handleRespondInvite(si.id, 'confirm')}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <FaCheckCircle className="w-3.5 h-3.5" />
                        <span>Participate &amp; Confirm Time</span>
                      </button>

                      <button
                        type="button"
                        disabled={submittingId === si.id}
                        onClick={() => handleRespondInvite(si.id, 'decline')}
                        className="px-3.5 py-2 rounded-xl bg-white border border-gray-300 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-gray-50"
                      >
                        <FaTimesCircle className="w-3.5 h-3.5" />
                        <span>No thanks (written only)</span>
                      </button>
                    </div>
                  </div>
                )}

                {si.status === 'confirmed' && si.selectedSlot && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>Appointment confirmed:</strong> {si.selectedSlot.label}
                    </span>
                    {si.confirmationCode && (
                      <span className="font-mono font-bold">
                        Ref: {si.confirmationCode}
                      </span>
                    )}
                  </div>
                )}

                {si.status === 'completed' && si.outcomeSummary && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                    <strong>Interview outcome:</strong> {si.outcomeSummary}
                  </div>
                )}
              </div>
            ))}
          </div>
        </article>
      )}
    </section>
  );
}
