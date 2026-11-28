import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  orderFindMany: vi.fn(),
  invoiceFindMany: vi.fn(),
  requireActiveEligibility: vi.fn(),
  requirePermission: vi.fn(),
}));

vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/eligibility', () => ({ requireActiveEligibility: m.requireActiveEligibility }));
vi.mock('@/lib/auth/rbac', () => ({ requirePermission: m.requirePermission, PermissionDeniedError: class PermissionDeniedError extends Error {} }));
vi.mock('@/lib/prisma', () => ({ prisma: { order: { findMany: m.orderFindMany }, invoice: { findMany: m.invoiceFindMany } } }));

import { GET as getOrders } from '@/app/api/v2/orders/route';
import { GET as getInvoices } from '@/app/api/v2/invoices/route';

describe('receiving clerk boundaries', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.requireActiveEligibility.mockResolvedValue(undefined);
    m.requirePermission.mockResolvedValue(undefined);
    m.actor.mockResolvedValue({ id: 'u1', tenantId: 't1', platformRole: 'HOTEL', role: 'RECEIVING_CLERK' });
  });

  it('hides prices from receiving clerk on orders API', async () => {
    m.orderFindMany.mockResolvedValue([{ id: 'o1', orderNumber: 'HV-1', status: 'IN_TRANSIT', total: 114, subtotal: 100, vatAmount: 14, currency: 'EGP', createdAt: new Date(), hotel: { name: 'H' }, supplier: { name: 'S' } }]);
    const res = await getOrders(new Request('http://localhost/api/v2/orders?limit=10'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.orders[0].total).toBeUndefined();
    expect(body.orders[0].subtotal).toBeUndefined();
    expect(body.orders[0].vatAmount).toBeUndefined();
  });

  it('blocks receiving clerk from invoices API', async () => {
    const res = await getInvoices();
    expect(res.status).toBe(403);
    expect(m.invoiceFindMany).not.toHaveBeenCalled();
  });
});
