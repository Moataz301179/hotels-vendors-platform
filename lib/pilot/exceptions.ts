import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { PilotError, pilotPropertyForActor, type PilotActor } from "./access";

export const PILOT_EXCEPTION_VERDICTS = ["OPEN", "TRUE_POSITIVE", "FALSE_POSITIVE"] as const;

export type DerivedException = {
  fingerprint: string;
  kind: "NO_GRN" | "AMOUNT_VARIANCE" | "RECEIPT_GAP";
  title: string;
  detail: string;
  refType: string;
  refId: string;
  amount: number | null;
  currency: string | null;
};

export const exceptionMarkSchema = z.object({
  exceptionId: z.string().trim().min(1).max(200),
  verdict: z.enum(PILOT_EXCEPTION_VERDICTS),
  note: z.string().trim().max(500).optional(),
});

export type ExceptionMarkInput = z.infer<typeof exceptionMarkSchema>;

/**
 * Upsert the exceptions the current close pack derives, preserving any human
 * verdict already recorded against the same fingerprint. Stale exceptions that
 * no longer derive are kept in history but not returned in the active queue.
 */
export async function syncPilotExceptions(property: { id: string; tenantId: string }, derived: DerivedException[]) {
  if (derived.length === 0) return { exceptions: [], created: 0 };
  const existing = await prisma.pilotException.findMany({
    where: { tenantId: property.tenantId, propertyId: property.id, fingerprint: { in: derived.map((item) => item.fingerprint) } },
    select: { fingerprint: true },
  });
  const existingKeys = new Set(existing.map((row) => row.fingerprint));
  const created = derived.filter((item) => !existingKeys.has(item.fingerprint)).length;
  for (const exception of derived) {
    const amount = exception.amount === null ? null : new Prisma.Decimal(exception.amount).toDecimalPlaces(2);
    await prisma.pilotException.upsert({
      where: { tenantId_propertyId_fingerprint: { tenantId: property.tenantId, propertyId: property.id, fingerprint: exception.fingerprint } },
      update: { kind: exception.kind, title: exception.title, detail: exception.detail, refType: exception.refType, refId: exception.refId, amount, currency: exception.currency },
      create: {
        tenantId: property.tenantId, propertyId: property.id, fingerprint: exception.fingerprint,
        kind: exception.kind, title: exception.title, detail: exception.detail, refType: exception.refType, refId: exception.refId,
        amount, currency: exception.currency, verdict: "OPEN",
      },
    });
  }
  const exceptions = await prisma.pilotException.findMany({
    where: { tenantId: property.tenantId, propertyId: property.id, fingerprint: { in: derived.map((item) => item.fingerprint) } },
    orderBy: [{ verdict: "asc" }, { createdAt: "desc" }],
  });
  return { exceptions, created };
}

/** Read-only lookup of stored exceptions for the current derived set (no writes). */
export async function readPilotExceptions(property: { id: string; tenantId: string }, derived: DerivedException[]) {
  if (derived.length === 0) return [];
  return prisma.pilotException.findMany({
    where: { tenantId: property.tenantId, propertyId: property.id, fingerprint: { in: derived.map((item) => item.fingerprint) } },
    orderBy: [{ verdict: "asc" }, { createdAt: "desc" }],
  });
}

/** Mark an exception true/false positive (or reopen it). Tenant + property scoped. */
export async function markPilotException(actor: PilotActor, propertyId: string, input: ExceptionMarkInput, now = new Date()) {
  const property = await pilotPropertyForActor(actor, propertyId);
  const existing = await prisma.pilotException.findFirst({
    where: { id: input.exceptionId, tenantId: property.tenantId, propertyId: property.id },
    select: { id: true, fingerprint: true, kind: true, verdict: true },
  });
  if (!existing) throw new PilotError("EXCEPTION_NOT_FOUND", 404, "Exception not found for this property.");

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.pilotException.update({
      where: { id: existing.id },
      data: {
        verdict: input.verdict,
        verdictNote: input.note ?? null,
        markedById: input.verdict === "OPEN" ? null : actor.id ?? null,
        markedAt: input.verdict === "OPEN" ? null : now,
      },
    });
    await appendAuditEntry({
      entityName: "HOTEL",
      entityId: property.hotelId,
      actionType: "UPDATED",
      tenantId: property.tenantId,
      actorId: actor.id ?? null,
      actorRole: actor.platformRole,
      changes: { kind: "PILOT_EXCEPTION_MARKED", propertyId: property.id, exceptionId: existing.id, fingerprint: existing.fingerprint, from: existing.verdict, to: input.verdict, note: input.note ?? null },
    }, tx);
    return row;
  }, { isolationLevel: "RepeatableRead" });

  return { id: updated.id, verdict: updated.verdict, verdictNote: updated.verdictNote, markedAt: updated.markedAt };
}
