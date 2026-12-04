import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';

// A fee document is the supplier's own liability record. It is scoped to the
// supplier identity on the session, never to a tenant-wide read.
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'SUPPLIER' || !actor.supplierId) return NextResponse.json({ error: 'VERIFIED_SUPPLIER_CONTEXT_REQUIRED' }, { status: 403 });
  const invoices = await prisma.supplierFeeInvoice.findMany({
    where: { supplierId: actor.supplierId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { order: { select: { orderNumber: true, hotel: { select: { name: true } } } } },
  });
  return NextResponse.json({ invoices: invoices.map(({ order, ...row }) => ({ ...row, orderNumber: order?.orderNumber ?? null, hotelName: order?.hotel?.name ?? null })) });
}
