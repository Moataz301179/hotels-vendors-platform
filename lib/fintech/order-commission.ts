import type { Prisma } from "@prisma/client";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

/**
 * Marketplace commission on order confirmation.
 *
 * Recorded in the SAME transaction as the CONFIRMED transition (see
 * app/api/v2/orders/route.ts) with the rate and gross stored on every record,
 * so a supplier can always see the arithmetic behind their deduction.
 *
 * This is a supplier-side take-rate on the confirmed purchase order - it is
 * NOT a fee on factoring disbursements (the platform never deducts from those;
 * see lib/fintech/hub-revenue.ts).
 */

export const DEFAULT_MARKETPLACE_RATE = 0.025;

export function marketplaceRate(): number {
  const raw = Number(process.env.HV_MARKETPLACE_COMMISSION_RATE);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 0.2) return raw;
  return DEFAULT_MARKETPLACE_RATE;
}

export type CommissionBreakdown = { rate: number; grossAmount: number; commission: number; netAmount: number };

export function computeOrderCommission(grossAmount: number, rate = marketplaceRate()): CommissionBreakdown {
  if (!Number.isFinite(grossAmount) || grossAmount < 0) throw new Error("INVALID_GROSS_AMOUNT");
  const gross = Number(grossAmount.toFixed(2));
  const commission = Number((gross * rate).toFixed(2));
  return { rate, grossAmount: gross, commission, netAmount: Number((gross - commission).toFixed(2)) };
}

/**
 * Idempotent: the unique orderId guarantees one commission per confirmed
 * order. Runs inside the caller's transaction so a confirmation can never
 * commit without its commission record (and vice versa).
 */
export async function recordOrderCommission(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    tenantId: string;
    supplierId: string;
    grossAmount: number;
    currency?: string;
    actorId?: string | null;
    actorRole?: string | null;
  },
): Promise<CommissionBreakdown | null> {
  const existing = await tx.platformCommission.findUnique({ where: { orderId: params.orderId } });
  if (existing) return null;
  const breakdown = computeOrderCommission(params.grossAmount);
  await tx.platformCommission.create({
    data: {
      orderId: params.orderId,
      tenantId: params.tenantId,
      supplierId: params.supplierId,
      grossAmount: breakdown.grossAmount,
      rate: breakdown.rate,
      commission: breakdown.commission,
      netAmount: breakdown.netAmount,
      currency: params.currency ?? "EGP",
      basis: "MARKETPLACE_ORDER_CONFIRMATION",
    },
  });
  await appendAuditEntry(
    {
      entityName: "ORDER",
      entityId: params.orderId,
      actionType: "CREATED",
      tenantId: params.tenantId,
      actorId: params.actorId ?? null,
      actorRole: params.actorRole ?? null,
      changes: { commissionEntity: "PlatformCommission", orderId: params.orderId, supplierId: params.supplierId, ...breakdown },
    },
    tx,
  );
  return breakdown;
}
