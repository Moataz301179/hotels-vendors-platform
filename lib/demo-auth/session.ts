import { createHmac, timingSafeEqual } from 'node:crypto';
import { isDemoAuthEnabled } from './config';

export type DemoAuthRole = 'HOTEL' | 'SUPPLIER' | 'SHIPPING' | 'ADMIN';

export type DemoAuthPayload = {
  email: string;
  role: DemoAuthRole;
  iat: number;
  exp: number;
};

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}
function unb64url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}
function secret(env = process.env): string | null {
  const s = env.SESSION_SECRET || env.NEXTAUTH_SECRET;
  return s && s.length >= 16 ? s : null;
}

export function createDemoAuthToken(input: { email: string; role: DemoAuthRole; ttlSeconds?: number }, env = process.env): string {
  if (!isDemoAuthEnabled(env)) throw new Error('DEMO_AUTH_DISABLED');
  const sec = secret(env);
  if (!sec) throw new Error('DEMO_AUTH_SECRET_REQUIRED');
  const now = Math.floor(Date.now() / 1000);
  const payload: DemoAuthPayload = { email: input.email.toLowerCase(), role: input.role, iat: now, exp: now + (input.ttlSeconds ?? 8 * 60 * 60) };
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac('sha256', sec).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyDemoAuthToken(token: string | null | undefined, env = process.env): DemoAuthPayload | null {
  if (!isDemoAuthEnabled(env)) return null;
  const sec = secret(env);
  if (!sec || !token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', sec).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(unb64url(body)) as DemoAuthPayload;
    if (!payload?.email || !payload?.role || !payload?.exp) return null;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (!['HOTEL','SUPPLIER','SHIPPING','ADMIN'].includes(payload.role)) return null;
    return payload;
  } catch {
    return null;
  }
}
