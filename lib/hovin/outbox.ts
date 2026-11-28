import { prisma } from "@/lib/prisma";
import { createHash } from "crypto";

export type OutboxEntity = "PO" | "GRN" | "INVOICE" | "CREDIT_NOTE" | "DEBIT_NOTE";

export function buildDeterministicOutboxId(entity: OutboxEntity, entityId: string, payload: unknown) {
  const hash = createHash("sha256").update(JSON.stringify({ entity, entityId, payload })).digest("hex").slice(0, 24);
  return `${entity.toLowerCase()}_${entityId}_${hash}`;
}

export async function enqueueOutbox(params: { tenantId: string; entity: OutboxEntity; entityId: string; payload: Record<string, unknown> }) {
  const outboxId = buildDeterministicOutboxId(params.entity, params.entityId, params.payload);
  return prisma.erpOutbox.upsert({
    where: { outboxId },
    update: { payload: params.payload as object, status: "PENDING", lastError: null },
    create: { outboxId, tenantId: params.tenantId, entity: params.entity, entityId: params.entityId, payload: params.payload as object, status: "PENDING", attempts: 0 },
  });
}
