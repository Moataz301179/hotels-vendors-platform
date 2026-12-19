import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  quoteUpdateMany: vi.fn(),
  quoteFindFirst: vi.fn(),
  audit: vi.fn(),
  ledger: vi.fn(),
  transaction: vi.fn(),
  permission: vi.fn(),
}));
const PermissionDeniedErrorMock = vi.hoisted(() => class extends Error {});

vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/audit/tamper-proof', () => ({ appendAuditEntry: m.audit }));
vi.mock('@/lib/procurement/network-transaction-ledger', () => ({ appendNetworkTransactionEvent: m.ledger }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError: PermissionDeniedErrorMock }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: m.transaction,
    procurementQuote: { updateMany: m.quoteUpdateMany, findFirst: m.quoteFindFirst },
  },
}));

import { DELETE as withdrawQuote } from '@/app/api/v2/quotes/route';

const actor = { id: 'supplier-user', tenantId: 'supplier-tenant', platformRole: 'SUPPLIER', supplierId: 'supplier-a' };
const request = (body: unknown) => new Request('https://x/api/v2/quotes', {
  method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
});

describe('supplier quote withdrawal boundary', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(actor);
    m.permission.mockResolvedValue(undefined);
    m.quoteUpdateMany.mockResolvedValue({ count: 1 });
    m.quoteFindFirst.mockResolvedValue({ id: 'quote-a', rfqId: 'rfq-a', tenantId: 'hotel-tenant', status: 'WITHDRAWN' });
    m.audit.mockResolvedValue('audit-a');
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({
      procurementQuote: { updateMany: m.quoteUpdateMany, findFirst: m.quoteFindFirst },
    }));
  });

  afterEach(() => { vi.resetAllMocks(); });

  it('rejects a non-supplier actor before touching quote data', async () => {
    m.actor.mockResolvedValue({ ...actor, platformRole: 'HOTEL', supplierId: undefined });
    const response = await withdrawQuote(request({ quoteId: 'quote-a' }));
    expect(response.status).toBe(403);
    expect(m.quoteUpdateMany).not.toHaveBeenCalled();
  });

  it('requires the dedicated quote-submit permission before any write', async () => {
    m.permission.mockRejectedValue(new PermissionDeniedErrorMock('denied'));
    const response = await withdrawQuote(request({ quoteId: 'quote-a' }));
    expect(response.status).toBe(403);
    expect(m.quoteUpdateMany).not.toHaveBeenCalled();
  });

  it('withdraws only the supplier\u2019s own still-open quote through a conditional write', async () => {
    const response = await withdrawQuote(request({ quoteId: 'quote-a' }));
    expect(response.status).toBe(200);
    expect(m.quoteUpdateMany.mock.calls[0][0].where).toMatchObject({
      id: 'quote-a', supplierId: 'supplier-a', status: 'SUBMITTED', deletedAt: null,
      supplier: { id: 'supplier-a', tenantId: 'supplier-tenant', isVerified: true },
    });
    expect(m.quoteUpdateMany.mock.calls[0][0].data).toEqual({ status: 'WITHDRAWN' });
    expect(m.audit).toHaveBeenCalledTimes(1);
    expect(m.ledger).toHaveBeenCalledTimes(1);
  });

  it('refuses to withdraw a quote that is no longer open and writes no audit entry', async () => {
    m.quoteUpdateMany.mockResolvedValue({ count: 0 });
    const response = await withdrawQuote(request({ quoteId: 'quote-a' }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: 'QUOTE_NOT_WITHDRAWABLE' });
    expect(m.audit).not.toHaveBeenCalled();
    expect(m.ledger).not.toHaveBeenCalled();
  });
});
