import { NextResponse } from 'next/server';
import { ORG_SESSION_COOKIE } from '@/services/orgAuth';

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(ORG_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
