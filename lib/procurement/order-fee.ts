/**
 * The fee a placed order carries. Base is the merchandise subtotal, before VAT
 * and before delivery. The rate is whatever PlatformSettings holds at the
 * moment of placement; the order keeps the rate and the amount for good.
 */
import { supplierFeeBps } from "@/lib/fintech/fee-math";

export type OrderFeeSettings = { platformFeeRate: number | null; minOrderFee: number | null; maxOrderFee: number | null };
export const SUPPLIER_PLATFORM_FEE_PERCENT = supplierFeeBps() / 100;

/** Owner-authorized supplier-paid fee. The hotel total is never increased by this amount. */
export function supplierFeeFromMerchandise(base: number | string | null | undefined, monthlyGmvEgp = 0) {
  if (base === null || base === undefined || base === '') throw new Error('MERCHANDISE_SUBTOTAL_REQUIRED');
  const merchandise = Number(base);
  if (!Number.isFinite(merchandise) || merchandise < 0) throw new Error('MERCHANDISE_SUBTOTAL_REQUIRED');
  const percent = supplierFeeBps(monthlyGmvEgp) / 100;
  const baseMinor = Math.round(merchandise * 100);
  const feeMinor = Math.round(baseMinor * percent / 100);
  return { base: baseMinor / 100, rate: percent, amount: feeMinor / 100 };
}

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
