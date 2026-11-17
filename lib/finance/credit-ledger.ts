import { prisma } from "@/lib/prisma";

/**
 * Credit ledger reconciliation.
 *
 * Hotel.creditUsed is currently written by no code path; balances must be
 * derivable from the appended CreditTransaction ledger. This module computes
 * the ledger-derived drawdown and reports drift against stored state without
 * mutating anything.
 *
 * Ledger semantics (CreditTxnType):
 *   CREDIT_DRAW          increases credit used
 *   FACTORING_ADVANCE    increases credit used
 *   CREDIT_REPAY         decreases credit used
 *   FACTORING_COLLECTION decreases credit used
 *   ADJUSTMENT           counted by its amount sign
 */

export type LedgerTxnType = "CREDIT_DRAW" | "CREDIT_REPAY" | "FACTORING_ADVANCE" | "FACTORING_COLLECTION" | "ADJUSTMENT";
export type TxnSum = { type: LedgerTxnType; _sum: { amount: unknown } };

const POSITIVE_TYPES: ReadonlySet<LedgerTxnType> = new Set(["CREDIT_DRAW", "FACTORING_ADVANCE"]);

export function computeCreditUsedFromLedger(sums: readonly TxnSum[]): number {
  let used = 0;
  for (const sum of sums) {
    const amount = Number(sum._sum.amount ?? 0);
    if (!Number.isFinite(amount)) continue;
    if (sum.type === "ADJUSTMENT") used += amount;
    else used += POSITIVE_TYPES.has(sum.type) ? amount : -amount;
  }
  return used;
}

export type HotelCreditLedgerSummary = {
  hotelId: string;
  storedCreditUsed: number | null;
  computedCreditUsed: number;
  drift: number | null;
  transactionCount: number;
};

export async function getHotelCreditLedgerSummary(hotelId: string): Promise<HotelCreditLedgerSummary> {
  const [hotel, sums] = await Promise.all([
    prisma.hotel.findUnique({ where: { id: hotelId }, select: { creditUsed: true, deletedAt: true } }),
    prisma.creditTransaction.groupBy({
      by: ["type"],
      where: { hotelId, deletedAt: null },
      _sum: { amount: true },
    }),
  ]);
  if (!hotel) throw new Error("HOTEL_NOT_FOUND");
  const transactionCount = sums.reduce((total, sum) => total + Math.abs(Number((sum._sum as unknown as { count?: number }).count ?? 0)), 0);
  const computedCreditUsed = computeCreditUsedFromLedger(sums as readonly TxnSum[]);
  const storedCreditUsed = hotel.creditUsed == null ? null : Number(hotel.creditUsed);
  const drift = storedCreditUsed == null ? null : Number((storedCreditUsed - computedCreditUsed).toFixed(2));
  return { hotelId, storedCreditUsed, computedCreditUsed: Number(computedCreditUsed.toFixed(2)), drift, transactionCount };
}

export async function reconcileTenantCreditLedgers(tenantId: string): Promise<HotelCreditLedgerSummary[]> {
  const hotels = await prisma.hotel.findMany({
    where: { tenantId, deletedAt: null },
    select: { id: true },
    orderBy: { name: "asc" },
  });
  const summaries: HotelCreditLedgerSummary[] = [];
  for (const hotel of hotels) {
    summaries.push(await getHotelCreditLedgerSummary(hotel.id));
  }
  return summaries;
}
