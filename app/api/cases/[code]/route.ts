import { NextResponse } from 'next/server';
import {
  addEvidenceToCase,
  getCaseByCode,
  recordCaseCheckIn,
  updateCaseStatus,
} from '@/services/caseStore';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { CaseEvidence, CaseStatus } from '@/lib/caseTypes';

const VALID_STATUSES: CaseStatus[] = [
  'submitted',
  'under_review',
  'accepted',
  'contact_made',
  'service_given',
  'closed',
];

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const found = await getCaseByCode(code);
  if (!found) {
    return NextResponse.json(
      { error: `No case found for code ${code.toUpperCase()}` },
      { status: 404 }
    );
  }
  return NextResponse.json({ case: found });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = (await req.json()) as {
    status?: CaseStatus;
    addEvidence?: CaseEvidence[];
    checkIn?: 'safe' | 'urgent_help';
  };

  let updated = null;
  if (body.status && VALID_STATUSES.includes(body.status)) {
    const authedOrgId = await getAuthenticatedOrgId();
    if (!authedOrgId) {
      return NextResponse.json(
        { error: 'Organization login required to update case status.' },
        { status: 401 }
      );
    }
    updated = await updateCaseStatus(code, body.status);
  }
  if (Array.isArray(body.addEvidence) && body.addEvidence.length > 0) {
    updated = await addEvidenceToCase(code, body.addEvidence);
  }
  if (body.checkIn === 'safe' || body.checkIn === 'urgent_help') {
    updated = await recordCaseCheckIn(code, body.checkIn);
  }

  if (!updated) {
    return NextResponse.json({ error: 'Case not found or invalid update' }, { status: 404 });
  }

  return NextResponse.json({ case: updated });
}
