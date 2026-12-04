import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimit';
import { createCaseFromStory } from '@/services/caseStore';
import { IncidentTimeframe } from '@/lib/caseTypes';

export async function POST(req: Request) {
  const rl = checkRateLimit(req, 'assistant-handoff', 10);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      consent?: boolean;
      summary?: string;
      area?: string;
      timeframe?: IncidentTimeframe;
    };

    if (body.consent !== true) {
      return NextResponse.json(
        { error: 'Explicit survivor consent is required before creating a support case.' },
        { status: 400 }
      );
    }

    const summaryText = body.summary?.trim() || '';
    if (summaryText.length < 6) {
      return NextResponse.json(
        { error: 'Please share a brief description of what support you need first.' },
        { status: 400 }
      );
    }

    const created = await createCaseFromStory({
      story: summaryText,
      area: body.area?.trim() || 'Addis Ababa',
      timeframe: body.timeframe || 'within_24h',
      evidence: [],
    });

    return NextResponse.json(
      {
        caseCode: created.code,
        urgency: created.urgency,
        assignedOrganizations: created.offers.map((o) => ({
          id: o.orgId,
          name: o.orgName,
          roles: o.orgRoles,
        })),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Assistant handoff error:', err);
    return NextResponse.json(
      { error: 'Unable to connect your request right now. Please try /report directly.' },
      { status: 500 }
    );
  }
}
