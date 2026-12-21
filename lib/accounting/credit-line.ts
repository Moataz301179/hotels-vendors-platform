import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { postJournal } from "@/lib/accounting/chart-of-accounts";

/**
 * Credit Line — Limit / Used / Available
 *
 * Per hotel per tenant. Hard stop: if used > limit, new POs are BLOCKED.
 * No override without Funder + Admin + Human approval, logged.
 */

export interface CreditLineState {
  tenantId: string;
  hotelId: string;
  limit: number;
  used: number;
  available: number;
  status: string;
}

export interface CreditLineReconciliation {
  oldUsed: number;
  newUsed: number;
  paymentAllocated: number;
  /** Alias for the amount consumed by the reconcile action (payment or credit note). */
  paymentAllocatedToPrincipal: number;
  availableBefore: number;
  availableAfter: number;
  reconciled: boolean;
}

export async function getCreditLineState(params: { tenantId: string; hotelId: string }): Promise<CreditLineState> {
  const { tenantId, hotelId } = params;
  const line = await prisma.creditLine.findFirst({
    where: { tenantId, hotelId, deletedAt: null },
    select: { id: true, limit: true, used: true, status: true },
  });
  if (!line) throw new Error("CREDIT_LINE_NOT_FOUND");

  const used = Number(line.used ?? 0);
  const limit = Number(line.limit ?? 0);
  const available = Math.max(0, limit - used);

  // Audit fix #5: an inactive line blocks the hard stop even before arithmetic.
  if (line.status !== "ACTIVE") {
    throw new Error("CREDIT_LINE_INACTIVE");
  }

  return {
    tenantId,
    hotelId,
    limit,
    used,
    available,
    status: line.status,
  };
}

/**
 * Hard stop: check if a new PO amount exceeds available credit.
 * Throws CREDIT_LINE_EXCEEDED if it does.
 */
export async function checkCreditLineAvailable(params: {
  tenantId: string;
  hotelId: string;
  poAmount: number;
  actorId: string;
  actorRole: string;
}): Promise<{ allowed: boolean; state: CreditLineState; reason?: string }> {
  const { tenantId, hotelId, poAmount, actorId, actorRole } = params;
  const state = await getCreditLineState({ tenantId, hotelId });

  if (poAmount <= 0) throw new Error("PO_AMOUNT_INVALID");

  if (poAmount > state.available) {
    // Log blocked attempt
    await appendAuditEntry({
      entityName: "CREDIT_LINE",
      entityId: `${tenantId}-${hotelId}`,
      actionType: "PO_BLOCKED",
      tenantId,
      actorId,
      actorRole,
      changes: { hotelId, poAmount, available: state.available, limit: state.limit, used: state.used, reason: "CREDIT_LINE_EXCEEDED" },
    });

    return {
      allowed: false,
      state,
      reason: `PO amount ${poAmount} exceeds available credit ${state.available}. Available: ${state.available}, Limit: ${state.limit}, Used: ${state.used}.`,
    };
  }

  return { allowed: true, state };
}


/**
 * ATOMIC RESERVATION (audit fix #1 + #3): increment used with the over-limit
 * check inside the UPDATE predicate. No read-then-act race: two concurrent
 * reservations on the same (tenantId, hotelId) serialize on the row.
 * Must be called INSIDE the caller's transaction; throws CREDIT_LINE_EXCEEDED
 * / CREDIT_LINE_INACTIVE / CREDIT_LINE_NOT_FOUND on failure (caller maps to HTTP).
 */
export async function reserveCredit(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0] extends infer T ? T : never,
  params: {
    tenantId: string;
    hotelId: string;
    amount: number;
    orderId: string;
    actorId: string;
    actorRole: string;
  }
): Promise<{ reserved: true; usedAfter: number; limit: number }> {
  const { tenantId, hotelId, amount, orderId, actorId, actorRole } = params;
  if (amount <= 0) throw new Error("PO_AMOUNT_INVALID");

  const line = await tx.creditLine.findFirst({
    where: { tenantId, hotelId, deletedAt: null },
    select: { id: true, status: true },
  });
  if (!line) throw new Error("CREDIT_LINE_NOT_FOUND");
  if (line.status !== "ACTIVE") throw new Error("CREDIT_LINE_INACTIVE");

  // Atomic conditional increment: Prisma updateMany cannot express
  // "used + amount <= limit" (column-comparison), so the check lives in the
  // UPDATE's WHERE via raw SQL and returns the row-level success flag.
  const rows = await tx.$executeRaw`
    UPDATE "CreditLine"
       SET "used" = "used" + ${amount},
           "updatedAt" = NOW()
     WHERE "id" = ${line.id}
       AND "deletedAt" IS NULL
       AND "used" + ${amount} <= "limit"
  `;
  if (rows === 0) throw new Error("CREDIT_LINE_EXCEEDED");

  // Post-increment read for the audit trail (inside same tx).
  const after = await tx.creditLine.findUniqueOrThrow({
    where: { id: line.id },
    select: { limit: true, used: true },
  });
  const usedAfter = Number(after.used);
  const limit = Number(after.limit);
  if (usedAfter > limit) {
    // Should be impossible given the predicate above, but verify and roll back.
    throw new Error("CREDIT_LINE_EXCEEDED");
  }
  return { reserved: true, usedAfter, limit };
}

/** Reconcile credit line after a payment is allocated. */
export async function reconcileCreditLineAfterPayment(params: {
  tenantId: string;
  hotelId: string;
  paymentAllocatedToPrincipal: number;
}): Promise<CreditLineReconciliation> {
  const { tenantId, hotelId, paymentAllocatedToPrincipal } = params;

  const line = await prisma.creditLine.findFirst({
    where: { tenantId, hotelId, deletedAt: null },
    select: { id: true, used: true, limit: true },
  });
  if (!line) throw new Error("CREDIT_LINE_NOT_FOUND");

  const oldUsed = Number(line.used ?? 0);
  const limit = Number(line.limit ?? 0);

  // Principal reduces used; interest and HV fee do not reduce used (they are not principal).
  const newUsed = Math.max(0, oldUsed - paymentAllocatedToPrincipal);

  const availableBefore = Math.max(0, limit - oldUsed);
  const availableAfter = Math.max(0, limit - newUsed);

  await prisma.creditLine.update({
    where: { id: line.id },
    data: { used: newUsed },
  });

  // Audit reconciliation
  await appendAuditEntry({
    entityName: "CREDIT_LINE",
    entityId: line.id,
    actionType: "RECONCILED",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { oldUsed, newUsed, paymentAllocatedToPrincipal, availableBefore, availableAfter },
  });

  return {
    oldUsed,
    newUsed,
    paymentAllocated: paymentAllocatedToPrincipal,
    paymentAllocatedToPrincipal,
    availableBefore,
    availableAfter,
    reconciled: newUsed === oldUsed - paymentAllocatedToPrincipal,
  };
}

/** Reconcile after credit note (dispute resolution). */
export async function reconcileCreditLineAfterCreditNote(params: {
  tenantId: string;
  hotelId: string;
  creditNoteAmount: number;
}): Promise<CreditLineReconciliation> {
  const { tenantId, hotelId, creditNoteAmount } = params;

  const line = await prisma.creditLine.findFirst({
    where: { tenantId, hotelId, deletedAt: null },
    select: { id: true, used: true, limit: true },
  });
  if (!line) throw new Error("CREDIT_LINE_NOT_FOUND");

  const oldUsed = Number(line.used ?? 0);
  const limit = Number(line.limit ?? 0);
  const newUsed = Math.max(0, oldUsed - creditNoteAmount);
  const availableBefore = Math.max(0, limit - oldUsed);
  const availableAfter = Math.max(0, limit - newUsed);

  await prisma.creditLine.update({
    where: { id: line.id },
    data: { used: newUsed },
  });

  // Audit
  await appendAuditEntry({
    entityName: "CREDIT_LINE",
    entityId: line.id,
    actionType: "CREDIT_NOTE",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { oldUsed, newUsed, creditNoteAmount, availableBefore, availableAfter },
  });

  return {
    oldUsed,
    newUsed,
    paymentAllocated: creditNoteAmount,
    paymentAllocatedToPrincipal: creditNoteAmount,
    availableBefore,
    availableAfter,
    reconciled: newUsed === oldUsed - creditNoteAmount,
  };
}

/** Initialize or get credit line for a hotel. Returns ACTIVE state. */
export async function initializeCreditLine(params: { tenantId: string; hotelId: string; limit: number }): Promise<{ id: string; limit: number; used: number; available: number }> {
  const { tenantId, hotelId, limit } = params;

  // Check if exists
  const existing = await prisma.creditLine.findFirst({
    where: { tenantId, hotelId, deletedAt: null },
  });
  if (existing) {
    const used = Number(existing.used ?? 0);
    return { id: existing.id, limit, used, available: Math.max(0, limit - used) };
  }

  const created = await prisma.creditLine.create({
    data: { tenantId, hotelId, limit, used: 0, status: "ACTIVE", validFrom: new Date(), validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  });

  // Audit
  await appendAuditEntry({
    entityName: "CREDIT_LINE",
    entityId: created.id,
    actionType: "CREATED",
    tenantId,
    actorId: null,
    actorRole: null,
    changes: { hotelId, limit, used: 0, available: limit },
  });

  return { id: created.id, limit, used: 0, available: limit };
}