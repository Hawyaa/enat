import { NextResponse } from 'next/server';
import { getAuthenticatedOrgId } from '@/services/orgAuth';
import { getOrganizationById } from '@/services/caseStore';

export async function GET() {
  const orgId = await getAuthenticatedOrgId();
  if (!orgId) {
    return NextResponse.json({ organization: null });
  }
  const organization = await getOrganizationById(orgId);
  return NextResponse.json({ organization });
}
