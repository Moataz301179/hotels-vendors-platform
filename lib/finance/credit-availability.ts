import { prisma } from "@/lib/prisma";
import { computeCreditUsedFromLedger, type TxnSum } from "@/lib/finance/credit-ledger";

/**
 * Usable credit for a hotel, derived from records that exist in the migrated
 * schema: an ACTIVE approved CreditFacility (or the legacy Hotel.creditLimit)
 * minus the immutable CreditTransaction ledger drawdown.
 *
 * This is a read-only gate. It never charges the hotel and never mutates a
 * facility; draws and repayments remain the responsibility of the licensed
 * funder workflows that append CreditTransaction rows.
 */
export type CreditAvailability = {
  tenantId: string;
  hotelId: string;
  limit: number;
  used: number;
  available: number;
  facilityId: string | null;
  /** APPROVED_FACILITY means a usable funder-approved/legacy mirror limit exists. */
  source: "APPROVED_FACILITY" | "NONE";
};

export async function getHotelCreditAvailability(params: {
  tenantId: string;
  hotelId: string;
}): Promise<CreditAvailability | null> {
  const { tenantId, hotelId } = params;
  const [hotel, sumsResult] = await Promise.all([
    prisma.hotel.findFirst({
      where: { id: hotelId, tenantId, deletedAt: null },
      select: {
        id: true,
        creditLimit: true,
        creditFacilities: {
          where: { status: "ACTIVE", deletedAt: null },
          orderBy: { approvedAt: "desc" },
          take: 1,
          select: { id: true, limit: true, approvedAt: true },
        },
      },
    }),
    prisma.creditTransaction.groupBy({
      by: ["type"],
      where: { tenantId, hotelId, deletedAt: null },
      _sum: { amount: true },
    }),
  ]);
  if (!hotel) return null;

  const facility = (hotel.creditFacilities ?? [])[0] ?? null;
  const facilityLimit = facility ? Number(facility.limit ?? 0) : 0;
  const hasApprovedFacility = facility !== null && Number.isFinite(facilityLimit) && facilityLimit > 0;
  const limit = hasApprovedFacility ? facilityLimit : Number(hotel.creditLimit ?? 0);
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 0;
  const sums = Array.isArray(sumsResult) ? (sumsResult as readonly TxnSum[]) : [];
  const used = computeCreditUsedFromLedger(sums);

  const source: CreditAvailability["source"] = hasApprovedFacility
    ? "APPROVED_FACILITY"
    : safeLimit > 0
      ? "APPROVED_FACILITY"
      : "NONE";
  return {
    tenantId,
    hotelId,
    limit: safeLimit,
    used: Number.isFinite(used) ? used : 0,
    available: Math.max(0, safeLimit - (Number.isFinite(used) ? used : 0)),
    facilityId: hasApprovedFacility ? facility!.id : null,
    source,
  };
}
