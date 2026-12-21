import { rejectNativeFunding } from "@/lib/fintech/external-only";

/**
 * Legacy credit-gate entry points.
 *
 * HotelsVendors does not underwrite a facility or move money. A licensed funder
 * owns the limit; the authoritative commitment ledger lives in
 * `lib/accounting/credit-line.ts` and is called inside the order transaction.
 * These positional helpers remain as fail-closed compatibility exports so old
 * callers cannot accidentally acquire a native lending path.
 */
export async function checkCreditLimit(
  _hotelId: string,
  _proposedAmount: number
): Promise<{ allowed: boolean; available: number; reason?: string }> {
  return rejectNativeFunding();
}

export async function reserveCredit(
  _hotelId: string,
  _amount: number
): Promise<void> {
  return rejectNativeFunding();
}

export async function releaseCredit(
  _hotelId: string,
  _amount: number
): Promise<void> {
  return rejectNativeFunding();
}
