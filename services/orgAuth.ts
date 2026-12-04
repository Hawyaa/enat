import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ORG_SESSION_COOKIE = 'alewlsh_org_session';

const SESSION_SECRET =
  process.env.ORG_AUTH_SECRET ||
  process.env.SUPABASE_SECRET_KEY ||
  'alewlsh-dev-org-session-secret';

export function hashOrgPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyOrgPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function signOrgSessionToken(orgId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      orgId,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyOrgSessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { orgId?: string; exp?: number };
    if (!parsed.orgId || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.orgId;
  } catch {
    return null;
  }
}

export async function getAuthenticatedOrgId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ORG_SESSION_COOKIE)?.value;
  return verifyOrgSessionToken(token);
}
