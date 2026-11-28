import { describe, expect, it } from 'vitest';

describe('OC Step 1 contract events', () => {
  it('exports all nine contract event types', async () => {
    const mod = await import('@/lib/events/contract-events');
    expect(mod.CONTRACT_EVENT_TYPES).toEqual([
      'order.created',
      'po.approved',
      'po.sent',
      'carrier.assigned',
      'carrier.reassigned',
      'delivery.proof_confirmed',
      'goods.received',
      'invoice.matched',
      'invoice.disputed',
    ]);
  });

  it('converts decimal amounts to integer piastres once, half-up, per line', async () => {
    const { decimalToPiastres, buildPiastrePayload } = await import('@/lib/events/contract-events');
    expect(decimalToPiastres('10.005')).toBe(1001);
    expect(decimalToPiastres('10.004')).toBe(1000);
    expect(decimalToPiastres(1.335)).toBe(134);
    expect(buildPiastrePayload({ net: '100.00', vat: '14.00', gross: '114.00', carrierPayout: '12.50' })).toEqual({
      orderNetPiastres: 10000,
      vatPiastres: 1400,
      grossPiastres: 11400,
      carrierPayoutPiastres: 1250,
      currency: 'EGP',
    });
  });
});
