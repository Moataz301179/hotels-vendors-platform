export type PlanningInputItem = {
  sku: string;
  name: string;
  onHand: number;
  parLevel: number;
  avgDailyUse: number;
  daysSinceLastMove: number;
  leadTimeDays: number;
  demandSpikeRatio?: number;
};

export type PlanningStatus = 'OK' | 'REORDER' | 'SLOW_MOVING' | 'DEAD_STOCK';

export type PlanningRecommendation = {
  sku: string;
  name: string;
  status: PlanningStatus;
  suggestedOrderQty: number;
  reorderPoint: number;
  anomalies: string[];
  reason: string;
};

export function buildPlanningRecommendations(input: { items: PlanningInputItem[] }) {
  const items: PlanningRecommendation[] = input.items.map((item) => {
    const reorderPoint = Math.max(0, Math.ceil(item.avgDailyUse * item.leadTimeDays));
    const anomalies: string[] = [];
    if ((item.demandSpikeRatio ?? 1) >= 2) anomalies.push('DEMAND_SPIKE');
    if (item.onHand < 0) anomalies.push('NEGATIVE_STOCK');

    let status: PlanningStatus = 'OK';
    let suggestedOrderQty = 0;
    let reason = 'Within normal range.';

    if (item.daysSinceLastMove >= 90 && item.onHand > 0) {
      status = 'DEAD_STOCK';
      reason = 'No movement for 90+ days with on-hand stock.';
    } else if (item.daysSinceLastMove >= 30 && item.avgDailyUse <= 0.5 && item.onHand > 0) {
      status = 'SLOW_MOVING';
      reason = 'Low movement velocity over 30+ days.';
    } else if (item.onHand <= reorderPoint || item.onHand < item.parLevel * 0.35) {
      status = 'REORDER';
      suggestedOrderQty = Math.max(0, Math.ceil(item.parLevel - item.onHand));
      reason = 'On-hand below reorder/par threshold.';
    }

    return { sku: item.sku, name: item.name, status, suggestedOrderQty, reorderPoint, anomalies, reason };
  });

  return {
    generatedAt: new Date().toISOString(),
    autoPurchaseEnabled: false,
    items,
  };
}
