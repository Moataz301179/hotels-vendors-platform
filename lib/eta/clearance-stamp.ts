import type { Prisma } from "@prisma/client";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import {
  ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
  ETA_CLEARANCE_BYPASS_LABEL,
} from "./clearance";

type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;

export type ClearanceBypassStamp = {
  orderId: string;
  tenantId: string;
  actorId: string | null;
  actorRole: string | null;
  from: string;
  to: string;
};

/**
 * Permanently records that this order moved without tax clearance.
 *
 * The entry is written once per order, inside the same transaction as the
 * transition it allowed, so an order that has ever skipped the gate can never
 * later read as a cleared order. Idempotent: a repeat returns the first entry.
 */
export async function stampEtaClearanceBypass(
  tx: Prisma.TransactionClient,
  input: ClearanceBypassStamp,
): Promise<string> {
  const existing = await tx.auditLog.findFirst({
    where: {
      entityName: "ORDER",
      entityId: input.orderId,
      actionType: ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
    },
    select: { id: true },
  });
  if (existing) return existing.id;

  return appendAuditEntry(
    {
      entityName: "ORDER",
      entityId: input.orderId,
      actionType: ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
      tenantId: input.tenantId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      changes: {
        label: ETA_CLEARANCE_BYPASS_LABEL,
        reason: "ETA_CLEARANCE_BYPASS",
        environment: process.env.HV_ENVIRONMENT ?? "",
        from: input.from,
        to: input.to,
      },
    },
    tx,
  );
}

/** Order ids, out of the given set, that carry the clearance bypass stamp. */
export async function ordersMovedWithoutClearance(
  client: AuditClient,
  orderIds: string[],
): Promise<Set<string>> {
  if (orderIds.length === 0) return new Set();
  const rows = await client.auditLog.findMany({
    where: {
      entityName: "ORDER",
      entityId: { in: orderIds },
      actionType: ETA_CLEARANCE_BYPASS_AUDIT_ACTION,
    },
    select: { entityId: true },
  });
  return new Set(rows.map((row) => row.entityId));
}
