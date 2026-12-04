import { NextResponse } from 'next/server';
import { authenticateOrganization } from '@/services/caseStore';
import { ORG_SESSION_COOKIE, signOrgSessionToken } from '@/services/orgAuth';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    if (!body.email?.trim() || !body.password) {
      return NextResponse.json(
        { error: 'Organization email and password are required.' },
        { status: 400 }
      );
    }

    const org = await authenticateOrganization(body.email, body.password);
    if (!org) {
      return NextResponse.json(
        { error: 'Invalid organization email or password.' },
        { status: 401 }
      );
    }

    const token = signOrgSessionToken(org.id);
    const res = NextResponse.json({ organization: org });
    res.cookies.set(ORG_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed' },
      { status: 500 }
    );
  }
}
