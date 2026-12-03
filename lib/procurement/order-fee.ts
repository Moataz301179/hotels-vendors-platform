/**
 * The fee a placed order carries. Base is the merchandise subtotal, before VAT
 * and before delivery. The rate is whatever PlatformSettings holds at the
 * moment of placement; the order keeps the rate and the amount for good.
 */
export type OrderFeeSettings = { platformFeeRate: number | null; minOrderFee: number | null; maxOrderFee: number | null };

export function orderFeeFromSetting(base: number | null, settings: OrderFeeSettings | null) {
  if (base === null || !Number.isFinite(base)) return { base: null, rate: 0, amount: 0 };
  const rate = Math.max(0, Number.isFinite(Number(settings?.platformFeeRate)) ? Number(settings?.platformFeeRate) : 0);
  let amount = base * (rate / 100);
  const min = Number(settings?.minOrderFee ?? 0);
  const max = Number(settings?.maxOrderFee ?? 0);
  if (min > 0) amount = Math.max(amount, min);
  if (max > 0) amount = Math.min(amount, max);
  return { base, rate, amount: Math.round(amount * 100) / 100 };
}
