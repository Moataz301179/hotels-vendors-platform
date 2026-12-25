import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireHovinActor } from "@/lib/mobile/auth";
import { PermissionDeniedError, requirePermission } from '@/lib/auth/rbac';
import { orderActions } from '@/lib/v2-order-actions';
import { mobileRateLimit } from '@/lib/mobile/rate-limit';

const receivingRoles = ['OWNER', 'REGIONAL_GM', 'GM', 'FINANCIAL_CONTROLLER', 'RECEIVING_CLERK'];

/**
 * HOVIN reads the same protected purchase record as the web workspace.
 * The response intentionally excludes supplier, price, invoice, and source data.
 */
export async function GET(request: Request, context: { params: Promise<{ orderId: string }> }) {
  const limited = await mobileRateLimit(request);
  if (limited) return limited;
  const authResult = await requireHovinActor();
  if ("response" in authResult) return authResult.response;
  const actor = authResult.actor;
  if (actor.platformRole !== 'HOTEL' || !receivingRoles.includes(actor.role)) return NextResponse.json({ error: 'RECEIVING_ROLE_REQUIRED' }, { status: 403 });
  try {
    await requirePermission({ userId: actor.id, tenantId: actor.tenantId, platformRole: actor.platformRole }, 'order:update');
  } catch (error) {
    if (error instanceof PermissionDeniedError) return NextResponse.json({ error: 'RECEIPT_PERMISSION_REQUIRED' }, { status: 403 });
    throw error;
  }
  const { orderId } = await context.params;
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      tenantId: actor.tenantId,
      ...(actor.hotelId ? { hotelId: actor.hotelId } : {}),
      deletedAt: null,
    },
    select: {
      id: true, orderNumber: true, status: true, paymentGuaranteed: true, estimatedDelivery: true, currency: true,
      items: { where: { deletedAt: null }, select: { id: true, quantity: true, receivedQuantity: true, product: { select: { id: true, name: true, sku: true, unitOfMeasure: true, temperatureReq: true } } } },
    },
  });
  if (!order) return NextResponse.json({ error: 'ORDER_NOT_FOUND' }, { status: 404 });
  const canRecordReceipt = orderActions(actor, { status: order.status, supplierId: '', tenantId: actor.tenantId, paymentGuaranteed: order.paymentGuaranteed }).includes('RECEIVE');
  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentGuaranteed: order.paymentGuaranteed,
      estimatedDelivery: order.estimatedDelivery?.toISOString() ?? null,
      currency: order.currency,
      canRecordReceipt,
      items: order.items.map(item => { const receivedQuantity = item.receivedQuantity ?? 0; return { id: item.id, quantity: item.quantity, receivedQuantity, remainingQuantity: Math.max(0, item.quantity - receivedQuantity), requiresTemperature: Boolean(item.product.temperatureReq), temperatureRequirement: item.product.temperatureReq, product: { id: item.product.id, name: item.product.name, sku: item.product.sku, unitOfMeasure: item.product.unitOfMeasure } }; }),
    },
    receiptEndpoint: '/api/v2/grn',
  });
}
