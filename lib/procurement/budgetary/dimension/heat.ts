/**
 * Procurement + Budgetary Module — M5.3 winner heat.
 *
 * Deterministic heat score: `winnerCount * w1 + priceVariance * w2 − freshnessPenalty`, normalized 0–100.
 */
export function computeWinnerHeat(row: {
  winnerCount: number;
  priceVariancePct: number;
  daysSinceUpdate: number;
}): number {
  const w1 = 0.7;
  const w2 = 0.2;
  const freshnessPenalty = Math.min(row.daysSinceUpdate / 10, 1) * 0.1;
  const raw = row.winnerCount * w1 + row.priceVariancePct * w2 - freshnessPenalty;
  // Normalize to 0–100 relative to winnerCount max.
  const normalized = Math.max(0, Math.min(1, raw / Math.max(1, row.winnerCount * w1 + 5 * w2)));
  return Math.round(normalized * 100);
}
