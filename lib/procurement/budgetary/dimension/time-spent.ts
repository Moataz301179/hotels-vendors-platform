/**
 * Procurement + Budgetary Module — M5.4 time-spent label buckets.
 *
 * Interpretation (verified spec §5.4): elapsed = now − lastSelectedAt.
 * - ≤24h → "0-24h"
 * - 24h < elapsed ≤ 48h → "1-2d" (the 24h + 1d lookback)
 * - 48h < elapsed ≤ 72h → "< 3 days" (label still uses "< 3 days")
 * - elapsed > 72h → "3+ days"
 */
export type TimeSpentLabel = "0-24h" | "1-2d" | "< 3 days" | "3+ days";

export function timeSpentLabel(elapsedMs: number): TimeSpentLabel {
  const hours = Math.floor(elapsedMs / 3_600_000);
  if (hours <= 24) return "0-24h";
  if (hours <= 48) return "1-2d";
  if (hours <= 72) return "< 3 days";
  return "3+ days";
}
