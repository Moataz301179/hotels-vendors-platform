import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  invoiceFindFirst: vi.fn(),
  compute: vi.fn(),
}));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/accounting/invoice-match-flag', () => ({ isInvoiceMatchShadowEnabled: () => true }));
vi.mock('@/lib/accounting/invoice-match-db', () => ({ computeAndStoreInvoiceMatch: m.compute }));
vi.mock('@/lib/prisma', () => ({ prisma: { invoice: { findFirst: m.invoiceFindFirst } } }));

import { POST } from '@/app/api/v2/invoices/match/compute/route';

describe('invoice match role boundary', () => {
  beforeEach(() => { vi.resetAllMocks(); m.invoiceFindFirst.mockResolvedValue({ id: 'inv1', tenantId: 't1', orderId: 'o1' }); m.compute.mockResolvedValue({ id: 'm1' }); });
  it('blocks receiving clerk from compute endpoint', async () => {
    m.actor.mockResolvedValue({ id: 'u1', tenantId: 't1', platformRole: 'HOTEL', role: 'RECEIVING_CLERK' });
    const res = await POST(new Request('http://x', { method: 'POST', body: JSON.stringify({ invoiceId: 'inv1' }) }));
    expect(res.status).toBe(403);
    expect(m.compute).not.toHaveBeenCalled();
  });
});
