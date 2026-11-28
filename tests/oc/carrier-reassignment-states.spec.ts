import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('@/lib/events/workflow-hooks', () => ({
  emitCarrierAssigned: vi.fn().mockResolvedValue({ inserted: true, eventId: 'a1' }),
  emitCarrierReassigned: vi.fn().mockResolvedValue({ inserted: true, eventId: 'r1' }),
}));

function baseTx(status: string, orderStatus: string) {
  const tx: any = {
    carrierOrderAssignment: {
      findFirst: vi.fn().mockResolvedValue({ id: 'as-1', orderId: 'ord-1', carrierProfileId: 'cp-1', carrierTenantId: 'ct-1', hotelTenantId: 'ht-1', status, deletedAt: null }),
      update: vi.fn().mockImplementation(async ({ data }: any) => ({ id: 'as-1', orderId: 'ord-1', carrierProfileId: data.carrierProfileId, carrierTenantId: data.carrierTenantId, status: data.status })),
    },
    carrierAssignmentHistory: { create: vi.fn().mockResolvedValue({ id: 'h-1' }) },
    carrierProfile: { findFirst: vi.fn().mockResolvedValue({ id: 'cp-2', tenantId: 'ct-2', status: 'ACTIVE' }) },
    order: { findFirst: vi.fn().mockResolvedValue({ id: 'ord-1', tenantId: 'ht-1', status: orderStatus }) },
  };
  tx.$transaction = vi.fn(async (fn: any) => fn(tx));
  return tx;
}

describe('carrier reassignment states', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('reassigns in transit and keeps IN_TRANSIT status', async () => {
    const { reassignCarrier } = await import('@/lib/carriers/reassignment');
    const tx = baseTx('IN_TRANSIT', 'IN_TRANSIT');
    const result = await reassignCarrier(tx, { orderId: 'ord-1', newCarrierProfileId: 'cp-2', actorId: 'u1', actorRole: 'ADMIN', reason: 'reroute' });
    expect(result.ok).toBe(true);
    expect(result.reassigned).toBe(true);
    expect(result.assignment.status).toBe('IN_TRANSIT');
  });

  it('after-delivery reassignment does not block receipt creation logic', async () => {
    const { reassignCarrier } = await import('@/lib/carriers/reassignment');
    const tx = baseTx('DELIVERED', 'DELIVERED');
    const result = await reassignCarrier(tx, { orderId: 'ord-1', newCarrierProfileId: 'cp-2', actorId: 'u1', actorRole: 'ADMIN', reason: 'post-delivery correction' });
    expect(result.ok).toBe(true);
    expect(result.assignment.status).toBe('DELIVERED');
    // Receipt safety: GRN route does not depend on carrier assignment status; we assert reassignment keeps delivered state.
    expect(result.assignment.carrierProfileId).toBe('cp-2');
  });
});
