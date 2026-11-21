import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ transaction: vi.fn(), updateMany: vi.fn(), invoiceFindFirst: vi.fn(), audit: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: m.transaction } }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));

import { PaymentGuaranteeEvidenceError, PaymentGuaranteeTransitionError, setPaymentGuarantee } from '@/lib/auth/authority-matrix';

const input = {
  orderId: 'order-a',
  tenantId: 'hotel-a',
  method: 'DIRECT' as const,
  etaUuid: 'eta-123',
  referenceCode: 'VERIFIER-REF-42',
  guaranteeInvoiceId: 'invoice-1',
  verifiedBy: 'platform-admin',
  verifiedAt: new Date('2026-10-15T12:00:00.000Z'),
};

const tx = () => ({ order: { updateMany: m.updateMany }, invoice: { findFirst: m.invoiceFindFirst } });

describe('payment guarantee transaction', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.invoiceFindFirst.mockResolvedValue({ id: 'invoice-1' });
  });

  it('re-proves ETA evidence then commits the state change and its audit record together', async () => {
    m.updateMany.mockResolvedValue({ count: 1 });
    m.transaction.mockImplementation((work: (t: unknown) => unknown) => work(tx()));

    await setPaymentGuarantee(input);

    expect(m.invoiceFindFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: 'invoice-1', orderId: 'order-a', tenantId: 'hotel-a',
        etaStatus: 'ACCEPTED', etaUuid: 'eta-123', digitalSignature: { not: null },
      }),
    }));
    expect(m.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'order-a', tenantId: 'hotel-a', status: 'PENDING_APPROVAL', paymentGuaranteed: false, deletedAt: null }),
      data: expect.objectContaining({ paymentGuaranteed: true, paymentGuaranteeMethod: 'DIRECT', paymentGuaranteeSetAt: input.verifiedAt }),
    }));
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityId: 'order-a', tenantId: 'hotel-a', actorId: 'platform-admin',
      changes: expect.objectContaining({ etaValidated: true }),
    }), expect.anything());
  });

  it('fails closed without server-proved ETA evidence', async () => {
    m.invoiceFindFirst.mockResolvedValue(null);
    m.transaction.mockImplementation((work: (t: unknown) => unknown) => work(tx()));

    await expect(setPaymentGuarantee(input)).rejects.toBeInstanceOf(PaymentGuaranteeEvidenceError);
    expect(m.updateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it('fails closed when the order no longer satisfies the guarded transition', async () => {
    m.updateMany.mockResolvedValue({ count: 0 });
    m.transaction.mockImplementation((work: (t: unknown) => unknown) => work(tx()));

    await expect(setPaymentGuarantee(input)).rejects.toBeInstanceOf(PaymentGuaranteeTransitionError);
    expect(m.audit).not.toHaveBeenCalled();
  });
});
