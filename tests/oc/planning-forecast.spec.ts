import { describe, expect, it } from 'vitest';
import { buildPlanningRecommendations } from '@/lib/planning/recommendations';

describe('OC planning/forecast', () => {
  it('flags reorder, dead stock, slow moving and anomalies with suggested orders (no auto-purchase)', () => {
    const result = buildPlanningRecommendations({
      items: [
        { sku: 'A1', name: 'Towels', onHand: 5, parLevel: 20, avgDailyUse: 2, daysSinceLastMove: 1, leadTimeDays: 3 },
        { sku: 'B2', name: 'Old Sauce', onHand: 40, parLevel: 10, avgDailyUse: 0.1, daysSinceLastMove: 120, leadTimeDays: 5 },
        { sku: 'C3', name: 'Slow Soap', onHand: 30, parLevel: 15, avgDailyUse: 0.2, daysSinceLastMove: 45, leadTimeDays: 4 },
        { sku: 'D4', name: 'Spike Item', onHand: 50, parLevel: 20, avgDailyUse: 10, daysSinceLastMove: 0, leadTimeDays: 2, demandSpikeRatio: 3.5 },
      ],
    });

    const a1 = result.items.find(i => i.sku === 'A1');
    const b2 = result.items.find(i => i.sku === 'B2');
    const c3 = result.items.find(i => i.sku === 'C3');
    const d4 = result.items.find(i => i.sku === 'D4');

    expect(a1?.status).toBe('REORDER');
    expect(a1?.suggestedOrderQty).toBeGreaterThan(0);
    expect(b2?.status).toBe('DEAD_STOCK');
    expect(c3?.status).toBe('SLOW_MOVING');
    expect(d4?.anomalies).toContain('DEMAND_SPIKE');
    expect(result.autoPurchaseEnabled).toBe(false);
  });
});
