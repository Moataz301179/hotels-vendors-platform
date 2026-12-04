/**
 * Historical marketplace commission read model.
 *
 * RETIRED for new orders by owner decision (2026-11-21): production is strictly
 * referral-only and no supplier-side take-rate is charged on confirmation.
 * `app/api/v2/orders/route.ts` no longer calls a commission writer. The pure
 * helpers below remain solely so existing PlatformCommission rows can still be
 * displayed and reconciled with the arithmetic stored on each record.
 *
 * No code path in this module creates or mutates a commission record.
 */

export type CommissionBreakdown = { rate: number; grossAmount: number; commission: number; netAmount: number };

export function computeOrderCommission(grossAmount: number, rate: number): CommissionBreakdown {
  if (!Number.isFinite(rate) || rate < 0) throw new Error("RATE_NOT_PROVIDED");
  if (!Number.isFinite(grossAmount) || grossAmount < 0) throw new Error("INVALID_GROSS_AMOUNT");
  const gross = Number(grossAmount.toFixed(2));
  const commission = Number((gross * rate).toFixed(2));
  return { rate, grossAmount: gross, commission, netAmount: Number((gross - commission).toFixed(2)) };
}
