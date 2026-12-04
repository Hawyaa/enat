import { NextResponse } from 'next/server';
import {
  answerWrittenInterview,
  completeScheduledInterview,
  createWrittenInterviewRequest,
  respondToScheduledInterview,
  reviewWrittenInterview,
  sendScheduledInterviewInvite,
} from '@/services/caseStore';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { InterviewChannel } from '@/lib/caseTypes';

type InterviewAction =
  | 'create_written_request'
  | 'answer_written_interview'
  | 'review_written_interview'
  | 'send_schedule_invite'
  | 'respond_schedule_invite'
  | 'complete_scheduled_interview';

const ORG_ONLY_ACTIONS = new Set<InterviewAction>([
  'create_written_request',
  'review_written_interview',
  'send_schedule_invite',
  'complete_scheduled_interview',
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;

  try {
    const body = (await req.json()) as {
      action?: InterviewAction;
      orgId?: string;
      interviewId?: string;
      // Method A
      title?: string;
      introNote?: string;
      questions?: string[];
      answers?: Array<{ itemId: string; answer: string }>;
      reviewNote?: string;
      // Method B
      purpose?: string;
      channel?: InterviewChannel;
      slotLabels?: string[];
      decision?: 'confirm' | 'decline';
      slotId?: string;
      reporterNote?: string;
      investigatorNotes?: string;
      outcomeSummary?: string;
    };

    if (!body.action) {
      return NextResponse.json({ error: 'action is required.' }, { status: 400 });
    }

    if (ORG_ONLY_ACTIONS.has(body.action)) {
      const authedOrgId = await getAuthenticatedOrgId();
      if (!authedOrgId) {
        return NextResponse.json(
          { error: 'Organization login required.' },
          { status: 401 }
        );
      }
      if (!body.orgId || authedOrgId !== body.orgId) {
        return NextResponse.json(
          { error: 'Not authorized for this organization.' },
          { status: 403 }
        );
      }
    }

    let updated = null;

    switch (body.action) {
      case 'create_written_request': {
        if (!Array.isArray(body.questions) || body.questions.every((q) => !q.trim())) {
          return NextResponse.json(
            { error: 'At least one follow-up question is required.' },
            { status: 400 }
          );
        }
        updated = await createWrittenInterviewRequest(code, body.orgId!, {
          title: body.title,
          introNote: body.introNote,
          questions: body.questions,
        });
        break;
      }

      case 'answer_written_interview': {
        if (!body.interviewId || !Array.isArray(body.answers)) {
          return NextResponse.json(
            { error: 'interviewId and answers are required.' },
            { status: 400 }
          );
        }
        const hasAnyAnswer = body.answers.some((a) => a.answer?.trim());
        if (!hasAnyAnswer) {
          return NextResponse.json(
            { error: 'Please answer at least one question before submitting.' },
            { status: 400 }
          );
        }
        updated = await answerWrittenInterview(code, body.interviewId, body.answers);
        break;
      }

      case 'review_written_interview': {
        if (!body.interviewId) {
          return NextResponse.json({ error: 'interviewId is required.' }, { status: 400 });
        }
        updated = await reviewWrittenInterview(
          code,
          body.orgId!,
          body.interviewId,
          body.reviewNote
        );
        break;
      }

      case 'send_schedule_invite': {
        const channel: InterviewChannel =
          body.channel === 'safe_phone_call' || body.channel === 'in_person_clinic'
            ? body.channel
            : 'in_app_voice_chat';
        if (
          !body.purpose?.trim() ||
          !Array.isArray(body.slotLabels) ||
          body.slotLabels.every((s) => !s.trim())
        ) {
          return NextResponse.json(
            { error: 'Purpose and at least one time slot are required.' },
            { status: 400 }
          );
        }
        updated = await sendScheduledInterviewInvite(code, body.orgId!, {
          purpose: body.purpose,
          channel,
          slotLabels: body.slotLabels,
        });
        break;
      }

      case 'respond_schedule_invite': {
        if (
          !body.interviewId ||
          (body.decision !== 'confirm' && body.decision !== 'decline')
        ) {
          return NextResponse.json(
            { error: 'interviewId and valid decision are required.' },
            { status: 400 }
          );
        }
        if (body.decision === 'confirm' && !body.slotId) {
          return NextResponse.json(
            { error: 'Please select an available time slot to confirm.' },
            { status: 400 }
          );
        }
        updated = await respondToScheduledInterview(code, body.interviewId, {
          decision: body.decision,
          slotId: body.slotId,
          reporterNote: body.reporterNote,
        });
        break;
      }

      case 'complete_scheduled_interview': {
        if (!body.interviewId || !body.outcomeSummary?.trim()) {
          return NextResponse.json(
            { error: 'interviewId and outcomeSummary are required.' },
            { status: 400 }
          );
        }
        updated = await completeScheduledInterview(code, body.orgId!, body.interviewId, {
          investigatorNotes: body.investigatorNotes || '',
          outcomeSummary: body.outcomeSummary,
        });
        break;
      }

      default:
        return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
    }

    if (!updated) {
      return NextResponse.json(
        { error: 'Case, organization, interview, or time slot not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ case: updated });
  } catch (err) {
    console.error('Case interview API error:', err);
    return NextResponse.json(
      { error: 'Failed to process interview action.' },
      { status: 500 }
    );
  }
}
