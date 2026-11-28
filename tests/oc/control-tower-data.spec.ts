import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    order: { findMany: vi.fn(async ({ where }: any) => where?.status === 'DELIVERED' ? [
      { id: 'o2', orderNumber: 'HV-2', status: 'DELIVERED', total: 114, currency: 'EGP', updatedAt: new Date('2026-11-28T10:00:00Z'), hotel: { name: 'Hotel A' }, supplier: { name: 'Supp A' }, carrierAssignments: [] },
    ] : [
      { id: 'o1', orderNumber: 'HV-1', status: 'APPROVED', total: 100, currency: 'EGP', updatedAt: new Date('2026-11-28T09:00:00Z'), hotel: { name: 'Hotel A' }, supplier: { name: 'Supp A' }, carrierAssignments: [{ carrierProfile: { user: { name: 'Carrier X' } } }] },
    ]) },
    carrierProfile: { findMany: vi.fn().mockResolvedValue([{ id: 'c1', status: 'ACTIVE', city: 'Cairo', user: { name: 'Carrier X', companyName: 'CX' }, _count: { orderAssignments: 2 } }]) },
    alertEscalation: { findMany: vi.fn().mockResolvedValue([{ id: 'a1', escalationLevel: 'L2', eventType: 'po.approved', orderId: 'o1', owner: 'HOTEL_APPROVER', nextStep: 'po.sent', overdueMinutes: 90 }]) },
  },
}));

describe('OC control tower data', () => {
  it('returns read-only operational sections', async () => {
    const { getControlTowerData } = await import('@/lib/alerts/control-tower-data');
    const data = await getControlTowerData();
    expect(data.ordersInProgress).toHaveLength(1);
    expect(data.ordersDelivered).toHaveLength(1);
    expect(data.carriers[0].name).toBe('CX');
    expect(data.tracking.length).toBeGreaterThan(0);
    expect(data.alerts[0].severity).toBe('warning');
  });
});
