import { describe, expect, it } from 'vitest';
import { buildPlanningRecommendations } from '@/lib/planning/recommendations';
import * as planning from '@/lib/planning/recommendations';

describe('OC planning auto-purchase guard', () => {
  it('never enables auto-purchase and does not expose submit/create order actions', () => {
    const result = buildPlanningRecommendations({
      items: [{ sku: 'X', name: 'X', onHand: 0, parLevel: 10, avgDailyUse: 2, daysSinceLastMove: 0, leadTimeDays: 3 }],
    });
    expect(result.autoPurchaseEnabled).toBe(false);
    expect((result as any).autoSubmit).toBeUndefined();
    expect((result as any).submit).toBeUndefined();
    expect(typeof (planning as any).submitPlanningOrders).toBe('undefined');
    expect(typeof (planning as any).autoPurchase).toBe('undefined');
    expect(typeof (planning as any).createPurchaseOrders).toBe('undefined');
  });
});
