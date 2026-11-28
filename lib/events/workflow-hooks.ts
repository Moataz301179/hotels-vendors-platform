import { buildPiastrePayload, createContractEvent } from './contract-events';
import { emitContractEvent } from './emit-contract-event';

type Db = any;

async function orderContext(db: Db, orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true, tenantId: true, supplierId: true, subtotal: true, vatAmount: true, total: true, currency: true,
      supplier: { select: { tenantId: true } },
    },
  });
  if (!order) return null;
  return order;
}

export async function emitOrderCreated(db: Db, input: { orderId: string; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId);
  if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({
    eventId: input.eventId,
    type: 'order.created',
    orderId: order.id,
    hotelOrgId: order.tenantId,
    supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER',
    carrierOrgId: null,
    actorRole: input.actorRole,
    occurredAt: input.occurredAt,
    payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), currency: 'EGP' }),
  }));
}

export async function emitPoApproved(db: Db, input: { orderId: string; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'po.approved', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), currency: 'EGP' }) }));
}

export async function emitPoSent(db: Db, input: { orderId: string; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'po.sent', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), currency: 'EGP' }) }));
}

export async function emitCarrierAssigned(db: Db, input: { orderId: string; carrierOrgId: string | null; actorRole: string; carrierPayout?: string | number | null; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'carrier.assigned', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: input.carrierOrgId ?? null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), carrierPayout: input.carrierPayout, currency: 'EGP' }) }));
}

export async function emitCarrierReassigned(db: Db, input: { orderId: string; carrierOrgId: string | null; actorRole: string; carrierPayout?: string | number | null; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'carrier.reassigned', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: input.carrierOrgId ?? null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), carrierPayout: input.carrierPayout, currency: 'EGP' }) }));
}

export async function emitDeliveryProofConfirmed(db: Db, input: { orderId: string; carrierOrgId: string | null; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'delivery.proof_confirmed', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: input.carrierOrgId ?? null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), currency: 'EGP' }) }));
}

export async function emitGoodsReceived(db: Db, input: { orderId: string; carrierOrgId: string | null; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'goods.received', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: input.carrierOrgId ?? null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: buildPiastrePayload({ net: Number(order.subtotal ?? 0) || Number(order.total ?? 0) - Number(order.vatAmount ?? 0), vat: Number(order.vatAmount ?? 0), gross: Number(order.total ?? 0), currency: 'EGP' }) }));
}

export async function emitInvoiceMatched(db: Db, input: { orderId: string; invoiceId: string; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  const invoice = await db.invoice.findUnique({ where: { id: input.invoiceId }, select: { subtotal: true, vatAmount: true, total: true } });
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'invoice.matched', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: { ...buildPiastrePayload({ net: Number(invoice?.subtotal ?? order.subtotal ?? 0), vat: Number(invoice?.vatAmount ?? order.vatAmount ?? 0), gross: Number(invoice?.total ?? order.total ?? 0), currency: 'EGP' }), invoiceId: input.invoiceId } as any }));
}

export async function emitInvoiceDisputed(db: Db, input: { orderId: string; invoiceId: string; actorRole: string; occurredAt?: Date | string; eventId?: string }) {
  const order = await orderContext(db, input.orderId); if (!order) return { inserted: false, eventId: input.eventId ?? 'missing-order' };
  const invoice = await db.invoice.findUnique({ where: { id: input.invoiceId }, select: { subtotal: true, vatAmount: true, total: true } });
  return emitContractEvent(db, createContractEvent({ eventId: input.eventId, type: 'invoice.disputed', orderId: order.id, hotelOrgId: order.tenantId, supplierOrgId: order.supplier?.tenantId ?? order.supplierId ?? 'UNKNOWN_SUPPLIER', carrierOrgId: null, actorRole: input.actorRole, occurredAt: input.occurredAt, payload: { ...buildPiastrePayload({ net: Number(invoice?.subtotal ?? order.subtotal ?? 0), vat: Number(invoice?.vatAmount ?? order.vatAmount ?? 0), gross: Number(invoice?.total ?? order.total ?? 0), currency: 'EGP' }), invoiceId: input.invoiceId } as any }));
}
