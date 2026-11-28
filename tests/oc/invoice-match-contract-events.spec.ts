import { describe, expect, it, vi, beforeEach } from 'vitest';

const emitInvoiceMatched = vi.fn().mockResolvedValue({ inserted: true, eventId: 'e1' });
const emitInvoiceDisputed = vi.fn().mockResolvedValue({ inserted: true, eventId: 'e2' });

vi.mock('@/lib/events/workflow-hooks', () => ({ emitInvoiceMatched, emitInvoiceDisputed }));

const tx = {
  invoiceMatch: { create: vi.fn().mockResolvedValue({ id: 'match-1' }) },
  matchException: { createMany: vi.fn().mockResolvedValue({ count: 1 }) },
};
vi.mock('@/lib/prisma', () => ({ prisma: {
  orderItem: { findMany: vi.fn().mockResolvedValue([{ id: 'oi-1', orderId: 'ord-1', productId: 'p1', quantity: 10, unitPrice: 100, product: { category: 'Food' }, order: { deliveryDate: '2026-11-20' } }]) },
  goodsReceiptNote: { findMany: vi.fn().mockResolvedValue([{ id: 'grn-1', receivedAt: new Date('2026-11-21'), lineItems: [{ id: 'gl-1', grnId: 'grn-1', orderItemId: 'oi-1', productId: 'p1', orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0, expiryDate: null }] }]) },
  invoiceLine: { findMany: vi.fn().mockResolvedValue([{ id: 'il-1', invoiceId: 'inv-1', orderId: 'ord-1', productId: 'p1', quantity: 10, unitPrice: 100, expiryDate: null, etaStatus: null, etaUuid: null }]) },
  toleranceRule: { findMany: vi.fn().mockResolvedValue([]) },
  $transaction: vi.fn(async (fn: any) => fn(tx)),
} }));

describe('invoice match emits contract events', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('emits invoice.matched when shadow computation passes', async () => {
    const { computeAndStoreInvoiceMatch } = await import('@/lib/accounting/invoice-match-db');
    await computeAndStoreInvoiceMatch({ invoiceId: 'inv-1', tenantId: 'tenant-1', orderId: 'ord-1' });
    expect(emitInvoiceMatched).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ orderId: 'ord-1', invoiceId: 'inv-1' }));
    expect(emitInvoiceDisputed).not.toHaveBeenCalled();
  });

  it('emits invoice.disputed when shadow computation has exceptions', async () => {
    const { prisma } = await import('@/lib/prisma') as any;
    prisma.invoiceLine.findMany.mockResolvedValueOnce([{ id: 'il-1', invoiceId: 'inv-1', orderId: 'ord-1', productId: 'p1', quantity: 10, unitPrice: 120, expiryDate: null, etaStatus: null, etaUuid: null }]);
    const { computeAndStoreInvoiceMatch } = await import('@/lib/accounting/invoice-match-db');
    await computeAndStoreInvoiceMatch({ invoiceId: 'inv-1', tenantId: 'tenant-1', orderId: 'ord-1' });
    expect(emitInvoiceDisputed).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ orderId: 'ord-1', invoiceId: 'inv-1' }));
  });
});
