import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';

// The fee document is raised on the hotel's own order, so the hotel is the
// party that owes it. Scope strictly to the actor's tenant through the order.
export async function GET() {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'HOTEL') return NextResponse.json({ error: 'HOTEL_REQUIRED' }, { status: 403 });
  const invoices = await prisma.supplierFeeInvoice.findMany({
    where: { deletedAt: null, order: { tenantId: actor.tenantId, deletedAt: null } },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { order: { select: { orderNumber: true, status: true } }, supplier: { select: { name: true } } },
  });
  return NextResponse.json({
    invoices: invoices.map(({ order, supplier, ...row }) => ({
      ...row,
      orderNumber: order?.orderNumber ?? null,
      orderStatus: order?.status ?? null,
      supplierName: supplier?.name ?? null,
    })),
  });
}
