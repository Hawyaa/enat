import { NextResponse } from 'next/server';
import { registerOrganization } from '@/services/caseStore';
import { ORG_SESSION_COOKIE, signOrgSessionToken } from '@/services/orgAuth';
import { SupportRole } from '@/lib/caseTypes';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      area?: string;
      roles?: SupportRole[];
      description?: string;
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.password || body.password.length < 6) {
      return NextResponse.json(
        { error: 'Organization name, email, and a password (min 6 characters) are required.' },
        { status: 400 }
      );
    }

    const org = await registerOrganization({
      name: body.name,
      email: body.email,
      password: body.password,
      area: body.area || 'Addis Ababa',
      roles: Array.isArray(body.roles) ? body.roles : ['counseling'],
      description: body.description,
    });

    const token = signOrgSessionToken(org.id);
    const res = NextResponse.json({ organization: org }, { status: 201 });
    res.cookies.set(ORG_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Registration failed' },
      { status: 400 }
    );
  }
}
