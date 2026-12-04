import { NextResponse } from 'next/server';
import {
  listOrganizations,
  registerOrganization,
  setOrganizationVerified,
} from '@/services/caseStore';
import { SupportRole } from '@/lib/caseTypes';

export async function GET() {
  const organizations = await listOrganizations();
  return NextResponse.json({ organizations });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      roles?: SupportRole[];
      area?: string;
      description?: string;
    };

    if (!body.name || !body.name.trim()) {
      return NextResponse.json(
        { error: 'Organization name is required' },
        { status: 400 }
      );
    }

    const org = await registerOrganization({
      name: body.name,
      roles: Array.isArray(body.roles) ? body.roles : ['counseling'],
      area: body.area || 'Addis Ababa',
      description: body.description,
    });

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to register organization' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as {
      orgId?: string;
      verified?: boolean;
    };

    if (!body.orgId || typeof body.verified !== 'boolean') {
      return NextResponse.json(
        { error: 'orgId and verified boolean are required' },
        { status: 400 }
      );
    }

    const updated = await setOrganizationVerified(body.orgId, body.verified);
    if (!updated) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    return NextResponse.json({ organization: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update organization' },
      { status: 500 }
    );
  }
}
