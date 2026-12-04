import { NextResponse } from 'next/server';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { getOrganizationById } from '@/services/caseStore';
import {
  createSupportResource,
  deleteSupportResource,
  listSupportResources,
  sanitizeResourceForPublic,
  updateSupportResource,
} from '@/services/resourceStore';
import { ResourceCategory } from '@/lib/resourceTypes';

const VALID_CATEGORIES: ResourceCategory[] = [
  'psychological',
  'medical',
  'legal',
  'shelter',
  'social',
  'government',
];

async function requireVerifiedAdmin() {
  const orgId = await getAuthenticatedOrgId();
  if (!orgId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Admin login required.' },
        { status: 401 }
      ),
    };
  }
  const org = await getOrganizationById(orgId);
  if (!org || !org.verified) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: 'Verified admin/organization account required.' },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, org };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeUnverified = searchParams.get('includeUnverified') === 'true';

  if (includeUnverified) {
    const auth = await requireVerifiedAdmin();
    if (!auth.ok) return auth.response;
    const all = await listSupportResources({ includeUnverified: true });
    return NextResponse.json({
      resources: all.map(({ embedding: _emb, ...rest }) => {
        void _emb;
        return rest;
      }),
    });
  }

  const verified = await listSupportResources({ includeUnverified: false });
  return NextResponse.json({
    resources: verified.map(sanitizeResourceForPublic),
  });
}

export async function POST(req: Request) {
  const auth = await requireVerifiedAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      organizationName?: string;
      category?: ResourceCategory;
      contactInfo?: string;
      location?: string;
      confidentialLocation?: boolean;
      eligibility?: string;
      services?: string[] | string;
      sourceOfInfo?: string;
      verified?: boolean;
    };

    if (
      !body.organizationName?.trim() ||
      !body.category ||
      !VALID_CATEGORIES.includes(body.category) ||
      !body.contactInfo?.trim() ||
      !body.location?.trim() ||
      !body.sourceOfInfo?.trim()
    ) {
      return NextResponse.json(
        {
          error:
            'organizationName, valid category, contactInfo, location, and sourceOfInfo are required.',
        },
        { status: 400 }
      );
    }

    const services = Array.isArray(body.services)
      ? body.services
      : typeof body.services === 'string'
      ? body.services.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const created = await createSupportResource({
      organizationName: body.organizationName,
      category: body.category,
      contactInfo: body.contactInfo,
      location: body.location,
      confidentialLocation: body.confidentialLocation,
      eligibility: body.eligibility || 'Open to survivors seeking support.',
      services,
      sourceOfInfo: body.sourceOfInfo,
      verified: body.verified ?? true,
    });

    return NextResponse.json(
      { resource: sanitizeResourceForPublic(created) },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create resource' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireVerifiedAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      organizationName?: string;
      category?: ResourceCategory;
      contactInfo?: string;
      location?: string;
      confidentialLocation?: boolean;
      eligibility?: string;
      services?: string[] | string;
      sourceOfInfo?: string;
      verified?: boolean;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'Resource id is required.' }, { status: 400 });
    }

    const services = Array.isArray(body.services)
      ? body.services
      : typeof body.services === 'string'
      ? body.services.split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;

    const updated = await updateSupportResource(body.id, {
      ...(body.organizationName !== undefined && {
        organizationName: body.organizationName.trim(),
      }),
      ...(body.category && VALID_CATEGORIES.includes(body.category) && {
        category: body.category,
      }),
      ...(body.contactInfo !== undefined && { contactInfo: body.contactInfo.trim() }),
      ...(body.location !== undefined && { location: body.location.trim() }),
      ...(typeof body.confidentialLocation === 'boolean' && {
        confidentialLocation: body.confidentialLocation,
      }),
      ...(body.eligibility !== undefined && { eligibility: body.eligibility.trim() }),
      ...(services !== undefined && { services }),
      ...(body.sourceOfInfo !== undefined && {
        sourceOfInfo: body.sourceOfInfo.trim(),
      }),
      ...(typeof body.verified === 'boolean' && { verified: body.verified }),
    });

    if (!updated) {
      return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
    }

    return NextResponse.json({ resource: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update resource' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireVerifiedAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Resource id is required.' }, { status: 400 });
  }

  const deleted = await deleteSupportResource(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Resource not found.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
