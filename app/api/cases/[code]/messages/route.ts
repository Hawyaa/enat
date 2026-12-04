import { NextResponse } from 'next/server';
import { addMessageToCase } from '@/services/caseStore';
import { getAuthenticatedOrgId } from '@/services/orgAuth';

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = (await req.json()) as {
    orgId?: string;
    senderRole?: 'survivor' | 'organization';
    body?: string;
  };

  if (!body.orgId || !body.senderRole || !body.body?.trim()) {
    return NextResponse.json(
      { error: 'orgId, senderRole, and message body are required' },
      { status: 400 }
    );
  }

  if (body.senderRole === 'organization') {
    const authedOrgId = await getAuthenticatedOrgId();
    if (!authedOrgId || authedOrgId !== body.orgId) {
      return NextResponse.json(
        { error: 'Organization login required to send organization messages.' },
        { status: 401 }
      );
    }
  }

  const updated = await addMessageToCase(code, {
    orgId: body.orgId,
    senderRole: body.senderRole,
    body: body.body,
  });

  if (!updated) {
    return NextResponse.json(
      { error: 'Case or verified organization not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ case: updated });
}
