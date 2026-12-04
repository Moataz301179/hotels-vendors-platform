import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';

const STATUSES = ['ISSUED', 'PAID', 'VOID'];

export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'ADMIN') return NextResponse.json({ error: 'ADMIN_REQUIRED' }, { status: 403 });
  const requested = new URL(request.url).searchParams.get('status')?.toUpperCase() ?? '';
  const status = STATUSES.includes(requested) ? requested : undefined;
  const invoices = await prisma.supplierFeeInvoice.findMany({
    where: { deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { order: { select: { orderNumber: true } }, supplier: { select: { name: true } } },
  });
  return NextResponse.json({
    invoices: invoices.map(({ order, supplier, ...row }) => ({ ...row, orderNumber: order?.orderNumber ?? null, supplierName: supplier?.name ?? null })),
    statuses: STATUSES,
  });
}
