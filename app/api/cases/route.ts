import { NextResponse } from 'next/server';
import {
  createCaseFromStory,
  listAllCases,
  listOrganizations,
  projectCaseForOrganization,
} from '@/services/caseStore';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { CaseEvidence, IncidentTimeframe } from '@/lib/caseTypes';

export async function GET(req: Request) {
  try {
    const authedOrgId = await getAuthenticatedOrgId();
    if (!authedOrgId) {
      return NextResponse.json(
        { error: 'Organization login required.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const requestedOrgId = searchParams.get('orgId') || authedOrgId;
    if (requestedOrgId !== authedOrgId) {
      return NextResponse.json(
        { error: 'Forbidden: you can only view your own organization inbox.' },
        { status: 403 }
      );
    }

    const [orgs, cases] = await Promise.all([listOrganizations(), listAllCases()]);

    const org = orgs.find((o) => o.id === authedOrgId);
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    if (!org.verified) {
      return NextResponse.json(
        {
          verified: false,
          organization: org,
          cases: [],
          message: 'Organizations must be verified before viewing any survivor cases.',
        },
        { status: 403 }
      );
    }

    const projected = cases
      .map((c) => projectCaseForOrganization(c, org))
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return NextResponse.json({
      verified: true,
      organization: org,
      cases: projected,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to list cases' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      story?: string;
      area?: string;
      timeframe?: IncidentTimeframe;
      evidence?: CaseEvidence[];
    };

    const trimmedStory = body.story?.trim() || '';
    const hasEvidence = Array.isArray(body.evidence) && body.evidence.length > 0;
    const isRepeatedChars = /^(.)\1*$/i.test(trimmedStory.replace(/\s+/g, ''));

    if (!trimmedStory && !hasEvidence) {
      return NextResponse.json(
        { error: 'Please share your story or attach proof before organizing a case.' },
        { status: 400 }
      );
    }

    if (!hasEvidence && (trimmedStory.length < 6 || isRepeatedChars)) {
      return NextResponse.json(
        { error: 'Please write a few real words about what happened (or attach a voice note/photo) so we can organize your case.' },
        { status: 400 }
      );
    }

    const created = await createCaseFromStory({
      story: trimmedStory || 'Proof file uploaded without text.',
      area: body.area,
      timeframe: body.timeframe,
      evidence: Array.isArray(body.evidence) ? body.evidence : [],
    });

    return NextResponse.json({ case: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create confidential case' },
      { status: 500 }
    );
  }
}
