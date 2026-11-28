import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('@/lib/events/workflow-hooks', () => ({
  emitCarrierAssigned: vi.fn().mockResolvedValue({ inserted: true, eventId: 'a1' }),
  emitCarrierReassigned: vi.fn().mockResolvedValue({ inserted: true, eventId: 'r1' }),
}));

describe('carrier reassignment', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('reassigns before pickup and keeps append-only history', async () => {
    const { reassignCarrier } = await import('@/lib/carriers/reassignment');
    const tx: any = {
      carrierOrderAssignment: {
        findFirst: vi.fn().mockResolvedValue({ id: 'as-1', orderId: 'ord-1', carrierProfileId: 'cp-1', carrierTenantId: 'ct-1', hotelTenantId: 'ht-1', status: 'ASSIGNED', deletedAt: null }),
        update: vi.fn().mockResolvedValue({ id: 'as-1', orderId: 'ord-1', carrierProfileId: 'cp-2', carrierTenantId: 'ct-2', status: 'ASSIGNED' }),
      },
      carrierAssignmentHistory: { create: vi.fn().mockResolvedValue({ id: 'h-1' }) },
      carrierProfile: { findFirst: vi.fn().mockResolvedValue({ id: 'cp-2', tenantId: 'ct-2', status: 'ACTIVE' }) },
      order: { findFirst: vi.fn().mockResolvedValue({ id: 'ord-1', tenantId: 'ht-1', status: 'CONFIRMED' }) },
    };
    tx.$transaction = vi.fn(async (fn: any) => fn(tx));
    const result = await reassignCarrier(tx, { orderId: 'ord-1', newCarrierProfileId: 'cp-2', actorId: 'u1', actorRole: 'ADMIN', reason: 'better route' });
    expect(result.reassigned).toBe(true);
    expect(tx.carrierAssignmentHistory.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ orderId: 'ord-1', fromCarrierProfileId: 'cp-1', toCarrierProfileId: 'cp-2', reason: 'better route' }) }));
    const { emitCarrierReassigned } = await import('@/lib/events/workflow-hooks');
    expect(emitCarrierReassigned).toHaveBeenCalled();
  });

  it('allows reassignment after delivery without blocking receipt safety', async () => {
    const { reassignCarrier } = await import('@/lib/carriers/reassignment');
    const tx: any = {
      carrierOrderAssignment: {
        findFirst: vi.fn().mockResolvedValue({ id: 'as-1', orderId: 'ord-1', carrierProfileId: 'cp-1', carrierTenantId: 'ct-1', hotelTenantId: 'ht-1', status: 'DELIVERED', deletedAt: null }),
        update: vi.fn().mockResolvedValue({ id: 'as-1', orderId: 'ord-1', carrierProfileId: 'cp-2', carrierTenantId: 'ct-2', status: 'DELIVERED' }),
      },
      carrierAssignmentHistory: { create: vi.fn().mockResolvedValue({ id: 'h-2' }) },
      carrierProfile: { findFirst: vi.fn().mockResolvedValue({ id: 'cp-2', tenantId: 'ct-2', status: 'ACTIVE' }) },
      order: { findFirst: vi.fn().mockResolvedValue({ id: 'ord-1', tenantId: 'ht-1', status: 'DELIVERED' }) },
    };
    tx.$transaction = vi.fn(async (fn: any) => fn(tx));
    const result = await reassignCarrier(tx, { orderId: 'ord-1', newCarrierProfileId: 'cp-2', actorId: 'u1', actorRole: 'ADMIN', reason: 'post-delivery correction' });
    expect(result.reassigned).toBe(true);
    expect(result.assignment.status).toBe('DELIVERED');
  });
});
