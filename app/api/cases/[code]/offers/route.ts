import { NextResponse } from 'next/server';
import { updateOrgOfferOnCase } from '@/services/caseStore';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { ContactMethod, RevealLevel } from '@/lib/caseTypes';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const body = (await req.json()) as {
    orgId?: string;
    action?: 'offer' | 'accept_offer' | 'decline';
    offerMessage?: string;
    revealLevel?: RevealLevel;
    revealedFirstName?: string;
    revealedContact?: string;
    contactMethod?: ContactMethod;
  };

  if (!body.orgId) {
    return NextResponse.json({ error: 'orgId is required' }, { status: 400 });
  }

  if (body.action === 'offer' || body.action === 'decline') {
    const authedOrgId = await getAuthenticatedOrgId();
    if (!authedOrgId || authedOrgId !== body.orgId) {
      return NextResponse.json(
        { error: 'Organization login required for triage actions.' },
        { status: 401 }
      );
    }
  }

  const updated = await updateOrgOfferOnCase(code, body.orgId, {
    action: body.action,
    offerMessage: body.offerMessage,
    revealLevel: body.revealLevel,
    revealedFirstName: body.revealedFirstName,
    revealedContact: body.revealedContact,
    contactMethod: body.contactMethod,
  });

  if (!updated) {
    return NextResponse.json(
      { error: 'Case or verified organization not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({ case: updated });
}
