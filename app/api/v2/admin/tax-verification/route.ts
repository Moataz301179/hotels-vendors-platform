import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

async function admin() {
  const actor = await getActor();
  return actor?.platformRole === 'ADMIN' ? actor : null;
}

/**
 * Tax-ID verification is independent from account activation. Hybrid activation
 * lets verified hotel/supplier accounts in before tax verification; this queue
 * lets a platform administrator record the tax verification decision separately.
 */
export async function GET() {
  const actor = await admin();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      platformRole: { in: ['HOTEL', 'SUPPLIER'] },
      tenant: { deletedAt: null, verificationStatus: { not: 'VERIFIED' } },
    },
    select: {
      id: true, email: true, name: true, platformRole: true, role: true,
      tenant: { select: { id: true, name: true, taxId: true, verificationStatus: true } },
      hotel: { select: { name: true, commercialReg: true } },
      supplier: { select: { name: true, commercialReg: true } },
    },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
  return NextResponse.json({
    users: users.map((user) => ({
      id: user.id, email: user.email, name: user.name, platformRole: user.platformRole, role: user.role,
      tenantName: user.tenant?.name ?? null, taxId: user.tenant?.taxId ?? null,
      verificationStatus: user.tenant?.verificationStatus ?? 'UNVERIFIED',
      organisationName: user.hotel?.name ?? user.supplier?.name ?? null,
      commercialReg: user.hotel?.commercialReg ?? user.supplier?.commercialReg ?? null,
    })),
  });
}

const taxDecisionSchema = z.object({
  userId: z.string().min(1),
  taxVerification: z.enum(['VERIFY', 'REJECT', 'PENDING']),
  reviewNote: z.string().trim().min(10).max(1000),
});

export async function PATCH(req: Request) {
  const actor = await admin();
  if (!actor) return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });
  const parsed = taxDecisionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'userId, taxVerification and a review note of at least 10 characters are required' }, { status: 400 });

  const target = await prisma.user.findFirst({
    where: { id: parsed.data.userId, deletedAt: null, platformRole: { in: ['HOTEL', 'SUPPLIER'] } },
    select: { id: true, tenantId: true, platformRole: true, tenant: { select: { id: true, taxId: true, verificationStatus: true } } },
  });
  if (!target || !target.tenant) return NextResponse.json({ error: 'ORGANISATION_NOT_FOUND' }, { status: 404 });

  const decision = parsed.data.taxVerification;
  if (decision === 'VERIFY' && !target.tenant.taxId?.trim()) {
    return NextResponse.json({ error: 'TAX_ID_REQUIRED' }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.tenant.update({
      where: { id: target.tenantId },
      data: decision === 'VERIFY'
        ? { verificationStatus: 'VERIFIED', verifiedAt: new Date(), verifiedBy: actor.id }
        : decision === 'REJECT'
          ? { verificationStatus: 'REJECTED', verifiedAt: null, verifiedBy: actor.id }
          : { verificationStatus: 'PENDING', verifiedAt: null, verifiedBy: actor.id },
    });
    await appendAuditEntry({
      entityName: 'TENANT',
      entityId: target.tenantId,
      actionType: 'STATUS_CHANGED',
      tenantId: target.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: {
        kind: 'TAX_VERIFICATION_DECISION', from: target.tenant.verificationStatus, to: decision === 'VERIFY' ? 'VERIFIED' : decision === 'REJECT' ? 'REJECTED' : 'PENDING',
        platformRole: target.platformRole, reviewNote: parsed.data.reviewNote,
      },
    }, tx);
  });

  return NextResponse.json({ updated: true, taxVerification: decision === 'VERIFY' ? 'VERIFIED' : decision === 'REJECT' ? 'REJECTED' : 'PENDING' });
}
