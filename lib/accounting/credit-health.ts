import { prisma } from "@/lib/prisma";

export const DEFAULT_DRIFT_TOLERANCE = 100;
export const DEFAULT_MAX_SYNC_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface FunderBalanceObservation {
  limit: number;
  used: number;
  available: number;
  lastSyncedAt: Date;
  source: string;
}

export interface CreditHealthResult {
  ok: boolean;
  code?: "HV_FUNDER_BALANCE_DRIFT" | "FUNDER_DATA_STALE" | "CREDIT_LINE_NOT_FOUND";
  drift?: number;
  ageMs?: number;
  hv?: { limit: number; used: number; available: number };
  funder?: FunderBalanceObservation;
}

/** Compare the reservation ledger with a funder-pulled balance without writing. */
export async function assessCreditHealth(params: {
  tenantId: string;
  hotelId: string;
  funder: FunderBalanceObservation;
  driftTolerance?: number;
  maxSyncAgeMs?: number;
  now?: Date;
}): Promise<CreditHealthResult> {
  const now = params.now ?? new Date();
  const ageMs = Math.max(0, now.getTime() - params.funder.lastSyncedAt.getTime());
  if (ageMs > (params.maxSyncAgeMs ?? DEFAULT_MAX_SYNC_AGE_MS)) {
    return { ok: false, code: "FUNDER_DATA_STALE", ageMs, funder: params.funder };
  }

  const [lines, reservations] = await Promise.all([
    prisma.creditLine.findMany({
      where: { tenantId: params.tenantId, hotelId: params.hotelId, deletedAt: null, status: "ACTIVE", validFrom: { lte: now }, validTo: { gt: now } },
      select: { limit: true, used: true },
    }),
    prisma.creditReservation.aggregate({
      where: { tenantId: params.tenantId, hotelId: params.hotelId, status: "ACTIVE" },
      _sum: { amount: true, releasedAmount: true },
    }),
  ]);
  if (lines.length === 0) return { ok: false, code: "CREDIT_LINE_NOT_FOUND", funder: params.funder };

  const limit = lines.reduce((sum, line) => sum + Number(line.limit), 0);
  const importedUsed = lines.reduce((sum, line) => sum + Number(line.used ?? 0), 0);
  const held = Math.max(0, Number(reservations._sum.amount ?? 0) - Number(reservations._sum.releasedAmount ?? 0));
  const used = importedUsed + held;
  const drift = Math.abs(used - params.funder.used);
  const hv = { limit, used, available: Math.max(0, limit - used) };
  if (drift > (params.driftTolerance ?? DEFAULT_DRIFT_TOLERANCE)) {
    return { ok: false, code: "HV_FUNDER_BALANCE_DRIFT", drift, ageMs, hv, funder: params.funder };
  }
  return { ok: true, drift, ageMs, hv, funder: params.funder };
}

/** New orders are blocked when an unpaid schedule is past due. */
export async function assertNoOverdueSchedules(params: { tenantId: string; hotelId: string; now?: Date }): Promise<void> {
  const overdue = await prisma.schedule.count({
    where: {
      tenantId: params.tenantId,
      hotelId: params.hotelId,
      deletedAt: null,
      status: { in: ["ACTIVE", "PARTIALLY_PAID", "OVERDUE"] },
      dueDate: { lt: params.now ?? new Date() },
    },
  });
  if (overdue > 0) throw new Error("OVERDUE_CREDIT_SCHEDULE");
}
