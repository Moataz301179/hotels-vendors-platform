import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActor } from '@/lib/v2-auth';
import { appendAuditEntry } from '@/lib/audit/tamper-proof';

/**
 * The hotel records that it has paid a fee document.
 *
 * HOVIN does not move money and is not a payment provider. This route records
 * the payment reference the hotel holds, marks the document paid, and writes
 * both facts to the audit log so the supplier and an operator see the same
 * record. It never claims a settlement it did not receive a reference for.
 */
export async function POST(request: Request, ctx: { params: Promise<{ feeId: string }> }) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  if (actor.platformRole !== 'HOTEL') return NextResponse.json({ error: 'HOTEL_REQUIRED' }, { status: 403 });
  const { feeId } = await ctx.params;
  const body = await request.json().catch(() => null);
  const reference = typeof body?.reference === 'string' ? body.reference.trim().slice(0, 120) : '';
  const paidAt = body?.paidAt ? new Date(String(body.paidAt)) : new Date();
  if (reference.length < 3) return NextResponse.json({ error: 'A payment reference is required to record a fee as paid.' }, { status: 400 });
  if (Number.isNaN(paidAt.getTime())) return NextResponse.json({ error: 'The payment date must be a date.' }, { status: 400 });

  const fee = await prisma.supplierFeeInvoice.findFirst({
    where: { id: feeId, deletedAt: null, order: { tenantId: actor.tenantId } },
    select: { id: true, feeNumber: true, status: true, tenantId: true, orderId: true, feeAmount: true, currency: true },
  });
  if (!fee) return NextResponse.json({ error: 'Fee document not found for this organisation.' }, { status: 404 });
  if (fee.status === 'PAID') return NextResponse.json({ error: 'This fee document is already recorded as paid.' }, { status: 409 });
  if (fee.status !== 'ISSUED') return NextResponse.json({ error: 'Only an issued fee document can be recorded as paid.' }, { status: 409 });

  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.supplierFeeInvoice.update({ where: { id: fee.id }, data: { status: 'PAID' } });
    const auditLogId = await appendAuditEntry({
      entityName: 'INVOICE',
      entityId: fee.id,
      actionType: 'FULLY_PAID',
      tenantId: fee.tenantId,
      actorId: actor.id,
      actorRole: actor.platformRole,
      changes: { event: 'HOTEL_RECORDED_FEE_PAYMENT', feeNumber: fee.feeNumber, orderId: fee.orderId, feeAmount: fee.feeAmount?.toString(), currency: fee.currency, reference, paidAt: paidAt.toISOString(), settlement: 'RECORDED_BY_HOTEL' },
    }, tx);
    return { updated, auditLogId };
  });

  return NextResponse.json({ fee: { id: saved.updated.id, feeNumber: saved.updated.feeNumber, status: saved.updated.status }, reference, paidAt: paidAt.toISOString(), auditLogId: saved.auditLogId }, { status: 201 });
}
