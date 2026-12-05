import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';

/**
 * A supplier's own verification state, including the reviewer's reason.
 * Read-only: the supplier cannot change the outcome from here.
 */
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'SUPPLIER' || !actor.supplierId) {
    return NextResponse.json({ error: 'SUPPLIER_ROLE_REQUIRED' }, { status: 403 });
  }

  const supplier = await prisma.supplier.findFirst({
    where: { id: actor.supplierId, deletedAt: null },
    select: { id: true, name: true, isVerified: true, status: true, verificationNote: true, verificationDecidedAt: true, tenantId: true },
  });
  if (!supplier) return NextResponse.json({ error: 'SUPPLIER_NOT_FOUND' }, { status: 404 });

  const tenant = await prisma.tenant.findFirst({ where: { id: supplier.tenantId, deletedAt: null }, select: { verificationStatus: true, taxId: true } });
  const tenantStatus = tenant?.verificationStatus ?? null;
  const state = supplier.isVerified && tenantStatus === 'VERIFIED'
    ? 'VERIFIED'
    : tenantStatus === 'REJECTED'
      ? 'REJECTED'
      : 'AWAITING_REVIEW';

  return NextResponse.json({
    state,
    supplierId: supplier.id,
    isVerified: supplier.isVerified,
    tenantVerificationStatus: tenantStatus,
    note: supplier.verificationNote,
    decidedAt: supplier.verificationDecidedAt,
    hasTaxId: Boolean(tenant?.taxId),
    canTransact: state === 'VERIFIED',
  });
}
