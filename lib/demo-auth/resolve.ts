import { prisma } from '@/lib/prisma';
import type { User } from '@prisma/client';
import { isDemoAuthEnabled } from './config';
import { verifyDemoAuthToken } from './session';

export async function getDemoActorFromToken(token: string | null | undefined): Promise<User | null> {
  if (!isDemoAuthEnabled()) return null;
  const payload = verifyDemoAuthToken(token);
  if (!payload) return null;
  const user = await prisma.user.findFirst({
    where: { email: payload.email.toLowerCase(), deletedAt: null },
  });
  if (!user) return null;
  if (user.platformRole !== payload.role) return null;
  if (user.status !== 'ACTIVE' && user.status !== 'PENDING_VERIFICATION') return null;
  return user;
}
