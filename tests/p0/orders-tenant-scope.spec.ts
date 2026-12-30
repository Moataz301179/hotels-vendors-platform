import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ actor: vi.fn(), permission: vi.fn(), permissions: vi.fn(), findMany: vi.fn() }));
vi.mock('@/lib/v2-auth', () => ({ getActor: m.actor }));
vi.mock('@/lib/auth/rbac', () => ({ PermissionDeniedError: class extends Error {}, getUserPermissions:m.permissions, requirePermission: m.permission }));
vi.mock('@/lib/prisma', () => ({ prisma: { order: { findMany: m.findMany } } }));
vi.mock('@/lib/admin/managed-hotel-tenants', () => ({ managedHotelTenants: vi.fn() }));
vi.mock('@/lib/logistics/eta-compliance', () => ({ classifyEtaCompliance: vi.fn(() => 'UNKNOWN') }));

import { GET } from '@/app/api/v2/orders/route';

describe('orders supplier tenant boundary', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: 'supplier-user', tenantId: 'tenant-a', supplierId: 'supplier-a', platformRole: 'SUPPLIER' });
    m.permission.mockResolvedValue(undefined);
    m.findMany.mockResolvedValue([]);
  });

  it.each([
    [[], [], []],
    [['order:confirm'], ['SUPPLIER_ACCEPTED'], []],
    [['order:update'], [], ['IN_TRANSIT']],
  ])('returns readable records and only permitted supplier transitions', async (permissions, acceptance, dispatch) => {
    m.permissions.mockResolvedValue(permissions);
    m.findMany.mockResolvedValue(['APPROVED', 'CONFIRMED'].map(status => ({
      status, supplierId:'supplier-a', tenantId:'buyer-tenant', paymentGuaranteed:true,
    })));
    const response = await GET(new Request('https://example.test/api/v2/orders'));
    expect(response.status).toBe(200);
    const {orders} = await response.json();
    expect(orders.map((order: {allowedActions:string[]}) => order.allowedActions)).toEqual([acceptance, dispatch]);
    if (!acceptance.length) expect(orders[0].actionGuidance).toContain('order confirmation permission');
    if (!dispatch.length) expect(orders[1].actionGuidance).toContain('order update permission');
  });

  it('scopes supplier order reads by the globally unique supplier relationship', async () => {
    const response = await GET(new Request('https://hotelsvendors.test/api/v2/orders'));
    expect(response.status).toBe(200);
    expect(m.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { supplierId: 'supplier-a', supplier: { tenantId: 'tenant-a', deletedAt:null }, deletedAt: null },
    }));
  });

  it('scopes a directly opened order target to the supplier relationship and ignores foreign tenant params', async () => {
    await GET(new Request('https://hotelsvendors.test/api/v2/orders?order=order-other&tenantId=foreign-tenant'));
    expect(m.findMany.mock.calls[0][0].where).toEqual({
      id: 'order-other',
      supplierId: 'supplier-a',
      supplier: { tenantId: 'tenant-a', deletedAt: null },
      deletedAt: null,
    });
  });

  it('does not query supplier permissions when no orders are readable', async () => {
    m.findMany.mockResolvedValue([]);
    const response = await GET(new Request('https://hotelsvendors.test/api/v2/orders?order=foreign-order'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ orders: [] });
    expect(m.permissions).not.toHaveBeenCalled();
  });
});
