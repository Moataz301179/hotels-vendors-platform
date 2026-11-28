import { describe, expect, it, vi } from 'vitest';

describe('contract event store', () => {
  it('is append-only and idempotent on eventId', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'evt-1' });
    const prisma = { contractEvent: { create } } as any;
    const { emitContractEvent } = await import('@/lib/events/emit-contract-event');
    const event = {
      eventId: '11111111-1111-4111-8111-111111111111',
      version: 1 as const,
      type: 'order.created' as const,
      orderId: 'ord-1',
      hotelOrgId: 'hotel-1',
      supplierOrgId: 'sup-1',
      carrierOrgId: null,
      actorRole: 'HOTEL',
      occurredAt: '2026-11-28T00:00:00.000Z',
      payload: { orderNetPiastres: 10000, vatPiastres: 1400, grossPiastres: 11400, carrierPayoutPiastres: null, currency: 'EGP' as const },
    };
    await emitContractEvent(prisma, event);
    const err = Object.assign(new Error('dup'), { code: 'P2002' });
    create.mockRejectedValueOnce(err);
    await expect(emitContractEvent(prisma, event)).resolves.toEqual({ inserted: false, eventId: event.eventId });
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[0][0].data).toMatchObject({ eventId: event.eventId, type: 'order.created', version: 1 });
  });
});
