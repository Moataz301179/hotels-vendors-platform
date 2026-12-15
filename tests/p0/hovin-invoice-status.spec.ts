import { beforeEach, describe, expect, it, vi } from 'vitest';

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({ actor: vi.fn(), permission: vi.fn(), invoices: vi.fn(), audit: vi.fn() }));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock('@/lib/prisma', () => ({ prisma: { invoice: { findFirst: m.invoices }, auditLog: { findMany: m.audit } } }));

import { GET } from '@/app/api/v2/mobile/invoice-status/route';

const request = (query = '?invoiceId=inv-1') =>
  new Request(`http://local/api/v2/mobile/invoice-status${query}`);

describe('HOVIN read-only invoice status', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({
      id: 'finance-1', tenantId: 'hotel-1', hotelId: 'property-1',
      platformRole: 'HOTEL', role: 'FINANCIAL_CONTROLLER',
    });
    m.permission.mockResolvedValue(undefined);
    m.invoices.mockResolvedValue({
      id: 'inv-1', invoiceNumber: 'INV-100', status: 'ISSUED', etaStatus: 'VALIDATED',
      paymentStatus: 'UNPAID', issueDate: new Date('2026-10-18T12:00:00.000Z'),
      dueDate: new Date('2026-11-17T12:00:00.000Z'), currency: 'EGP', total: 1200, orderId: 'order-1',
      order: {
        id: 'order-1', orderNumber: 'PO-100', status: 'DELIVERED',
        approvals: [{
          id: 'ap-1', action: 'APPROVED', reason: 'Within hotel limit',
          createdAt: new Date('2026-10-10T10:00:00.000Z'),
          approver: { name: 'Finance Lead', role: 'FINANCIAL_CONTROLLER', platformRole: 'HOTEL' },
        }],
      },
    });
    m.audit.mockResolvedValue([{
      id: 'al-1', entityName: 'INVOICE', entityId: 'inv-1', actionType: 'SUBMITTED',
      actorRole: 'HOTEL', createdAt: new Date('2026-10-18T12:00:00.000Z'),
    }]);
  });

  it('returns tenant-scoped invoice facts and the recorded order approval chain only', async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(m.invoices).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: 'inv-1', tenantId: 'hotel-1', hotelId: 'property-1', deletedAt: null,
      }),
    }));
    const body = await response.json();
    expect(body.invoice.etaStatus).toBe('VALIDATED');
    expect(body.invoice.paymentStatus).toBe('UNPAID');
    expect(body.order.approvals).toEqual([{
      approverName: 'Finance Lead', approverRole: 'HOTEL', action: 'APPROVED',
      reason: 'Within hotel limit', at: '2026-10-10T10:00:00.000Z',
    }]);
    const text = JSON.stringify(body);
    expect(text).not.toContain('supplier');
    expect(text).not.toContain('etaUuid');
    expect(text).not.toContain('digitalSignature');
    expect(text).not.toContain('submissionLog');
    expect(text).not.toContain('factoringCompany');
  });

  it('rejects unauthenticated, wrong-role and invalid-id requests before querying', async () => {
    m.actor.mockResolvedValue(null);
    expect((await GET(request())).status).toBe(401);

    m.actor.mockResolvedValue({ id: 'vendor-1', tenantId: 'vendor-1', platformRole: 'SUPPLIER', role: 'CLERK' });
    expect((await GET(request())).status).toBe(403);

    m.actor.mockResolvedValue({
      id: 'finance-1', tenantId: 'hotel-1', hotelId: 'property-1',
      platformRole: 'HOTEL', role: 'RECEIVING_CLERK',
    });
    expect((await GET(request())).status).toBe(403);

    m.actor.mockResolvedValue({
      id: 'finance-1', tenantId: 'hotel-1', hotelId: 'property-1',
      platformRole: 'HOTEL', role: 'FINANCIAL_CONTROLLER',
    });
    expect((await GET(request(''))).status).toBe(400);
    expect((await GET(request('?invoiceId=' + 'x'.repeat(65)))).status).toBe(400);
    expect(m.invoices).not.toHaveBeenCalled();
  });

  it('requires persisted invoice and order read permissions before disclosure', async () => {
    m.permission.mockRejectedValue(new PermissionDeniedError('denied'));
    const response = await GET(request());
    expect(response.status).toBe(403);
    expect(m.invoices).not.toHaveBeenCalled();
  });

  it('returns 404 for an invoice outside the authenticated tenant', async () => {
    m.invoices.mockResolvedValue(null);
    expect((await GET(request())).status).toBe(404);
    expect(m.audit).not.toHaveBeenCalled();
  });
});
