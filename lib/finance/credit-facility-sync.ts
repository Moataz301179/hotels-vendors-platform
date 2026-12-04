import type { Prisma } from "@prisma/client";
import { computeCreditUsedFromLedger, type TxnSum } from "@/lib/finance/credit-ledger";

/**
 * Converts an approved funder facility into the hotel credit figures the rest
 * of the platform reads. Uses only tables present in the migrated schema:
 * CreditFacility (approval), CreditTransaction (drawdown), Hotel (mirror).
 *
 * It is idempotent: the same approval repeated with unchanged ledger state
 * reports changed: false and writes nothing. No money is moved here.
 */
type CreditDb = Pick<Prisma.TransactionClient, "creditFacility" | "hotel" | "creditTransaction">;

export type CreditFacilitySyncResult =
  | { ok: true; facilityId: string; hotelId: string; limit: number; used: number; available: number; changed: boolean }
  | { ok: false; code: string; message: string };

export async function syncApprovedFacilityToHotel(params: {
  tenantId: string;
  facilityId: string;
  db: CreditDb;
}): Promise<CreditFacilitySyncResult> {
  const { tenantId, facilityId, db } = params;

  const facility = await db.creditFacility.findFirst({
    where: { id: facilityId, tenantId, status: "ACTIVE", deletedAt: null },
    select: { id: true, hotelId: true, limit: true, approvedAt: true },
  });
  if (!facility || !facility.approvedAt) {
    return { ok: false, code: "APPROVED_FACILITY_NOT_FOUND", message: "Only an approved, active facility can set a usable credit line." };
  }

  const limit = Number(facility.limit ?? 0);
  if (!Number.isFinite(limit) || limit <= 0) {
    return { ok: false, code: "FACILITY_LIMIT_INVALID", message: "The approved facility has no usable limit." };
  }

  const [hotel, sums] = await Promise.all([
    db.hotel.findFirst({
      where: { id: facility.hotelId, tenantId, deletedAt: null },
      select: { id: true, creditLimit: true, creditUsed: true },
    }),
    db.creditTransaction.groupBy({
      by: ["type"],
      where: { tenantId, hotelId: facility.hotelId, deletedAt: null },
      _sum: { amount: true },
    }),
  ]);
  if (!hotel) {
    return { ok: false, code: "HOTEL_NOT_FOUND", message: "The facility hotel is not in this organization." };
  }

  const used = computeCreditUsedFromLedger(sums as readonly TxnSum[]);
  if (!Number.isFinite(used) || used < 0) {
    return { ok: false, code: "CREDIT_LEDGER_INVALID", message: "The credit ledger does not produce a usable balance." };
  }

  const roundedUsed = Number(used.toFixed(2));
  const changed = Number(hotel.creditLimit ?? 0) !== limit || Number(hotel.creditUsed ?? 0) !== roundedUsed;
  if (changed) {
    await db.hotel.update({
      where: { id: hotel.id },
      data: { creditLimit: limit, creditUsed: roundedUsed },
    });
  }

  return {
    ok: true,
    facilityId: facility.id,
    hotelId: hotel.id,
    limit,
    used: roundedUsed,
    available: Math.max(0, Number((limit - roundedUsed).toFixed(2))),
    changed,
  };
}
