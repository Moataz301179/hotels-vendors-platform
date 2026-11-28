import { NextResponse } from 'next/server';
import { isDemoAuthEnabled, createDemoAuthToken, DEMO_AUTH_COOKIE } from '@/lib/demo-auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  if (!isDemoAuthEnabled()) {
    return NextResponse.json({ error: 'DEMO_AUTH_DISABLED' }, { status: 404 });
  }
  const body = await req.json().catch(() => null) as { email?: string; role?: string } | null;
  const email = body?.email?.toLowerCase();
  const role = body?.role;
  if (!email || !role || !['HOTEL','SUPPLIER','SHIPPING','ADMIN'].includes(role)) {
    return NextResponse.json({ error: 'INVALID_DEMO_LOGIN' }, { status: 400 });
  }
  const user = await prisma.user.findFirst({ where: { email, platformRole: role as any, deletedAt: null } });
  if (!user) return NextResponse.json({ error: 'DEMO_USER_NOT_FOUND' }, { status: 404 });

  const token = createDemoAuthToken({ email, role: role as any });
  const res = NextResponse.json({ ok: true, email, role, userId: user.id });
  res.cookies.set(DEMO_AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 8 * 60 * 60,
  });
  return res;
}
