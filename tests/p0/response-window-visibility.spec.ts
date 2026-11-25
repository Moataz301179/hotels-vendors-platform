import { describe, expect, it } from 'vitest';
import { responseWindowClosed } from '@/lib/procurement/response-window';
import { toAnonymousQuoteComparison } from '@/lib/procurement/anonymous-commercial-disclosure';

describe('buyer response window visibility', () => {
  it('is closed only for a valid past deadline', () => {
    const now = Date.parse('2026-11-25T12:00:00Z');
    expect(responseWindowClosed('2026-11-25T11:59:59Z', now)).toBe(true);
    expect(responseWindowClosed('2026-11-25T12:00:01Z', now)).toBe(false);
    expect(responseWindowClosed(null, now)).toBe(false);
    expect(responseWindowClosed(undefined, now)).toBe(false);
    expect(responseWindowClosed('not-a-date', now)).toBe(false);
  });
  it('API-to-view mapping preserves the buyer RFQ deadline and no supplier identity', () => {
    const deadline = new Date('2026-11-26T11:00:00Z');
    const view = toAnonymousQuoteComparison({
      id: 'q1', supplierId: 'supplier-secret', quantity: 1, unitPrice: 100, currency: 'EGP', deliveryFee: 0, taxAmount: 0, leadTimeDays: null, validUntil: null,
      rfq: { id: 'r1', requestedQty: 1, status: 'QUOTED', responseDeadline: deadline, product: null },
    } as never, 0, {});
    expect((view.rfq as { responseDeadline: unknown }).responseDeadline).toEqual(deadline);
    expect(JSON.stringify(view)).not.toContain('supplier-secret');
  });
});
