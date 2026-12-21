import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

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
    where: { tenantId, hotelId, deletedAt: null, status: "ACTIVE", validFrom: { lte: new Date() }, validTo: { gt: new Date() } },
    orderBy: { validTo: "desc" },
    select: { id: true, limit: true, used: true, status: true },
  });
  if (!line) {
    const anyLine = await prisma.creditLine.findFirst({ where: { tenantId, hotelId, deletedAt: null }, select: { id: true } });
    throw new Error(anyLine ? "CREDIT_LINE_INACTIVE" : "CREDIT_LINE_NOT_FOUND");
  }
  const used = Number(line.used ?? 0);
  const limit = Number(line.limit ?? 0);
  return { tenantId, hotelId, limit, used, available: Math.max(0, limit - used), status: line.status };
}


/** Sum the commitments that currently occupy the hotel's facility. */
async function committedAmount(
  tx: Prisma.TransactionClient,
  params: { tenantId: string; hotelId: string },
): Promise<number> {
  const aggregate = await tx.creditReservation.aggregate({
    where: { tenantId: params.tenantId, hotelId: params.hotelId, status: "ACTIVE" },
    _sum: { amount: true, releasedAmount: true },
  });
  return Math.max(0, Number(aggregate._sum.amount ?? 0) - Number(aggregate._sum.releasedAmount ?? 0));
}

/** Derive the hotel's available facility across all current, ACTIVE rows. */
async function availableInTransaction(
  tx: Prisma.TransactionClient,
  params: { tenantId: string; hotelId: string; at?: Date },
): Promise<{ creditLineId: string; limit: number; committed: number; available: number }> {
  const at = params.at ?? new Date();
  const lines = await tx.creditLine.findMany({
    where: {
      tenantId: params.tenantId,
      hotelId: params.hotelId,
      deletedAt: null,
      status: "ACTIVE",
      validFrom: { lte: at },
      validTo: { gt: at },
    },
    orderBy: { validTo: "desc" },
    select: { id: true, limit: true, used: true, status: true, validFrom: true, validTo: true },
  });
  if (lines.length === 0) {
    const inactive = await tx.creditLine.findFirst({
      where: { tenantId: params.tenantId, hotelId: params.hotelId, deletedAt: null },
      select: { id: true },
    });
    throw new Error(inactive ? "CREDIT_LINE_INACTIVE" : "CREDIT_LINE_NOT_FOUND");
  }

  // Facility rows are periods. `used` is imported/legacy committed value held
  // on the row; new commitments live in the per-order reservation ledger. No
  // row is chosen as a global "latest" balance.
  const limit = lines.reduce((sum: number, line: { limit: unknown }) => sum + Number(line.limit), 0);
  const importedUsed = lines.reduce((sum: number, line: { used?: unknown }) => sum + Number(line.used ?? 0), 0);
  const committed = importedUsed + await committedAmount(tx, params);
  return { creditLineId: lines[0].id, limit, committed, available: Math.max(0, limit - committed) };
}

/**
 * Atomic, idempotent reservation for an order.
 *
 * The shared order advisory lock serializes every order-scoped lifecycle writer
 * (approval, rejection, funder acceptance and GRN). The unique CreditReservation
 * row makes retries return the original commitment instead of double-reserving.
 * Capacity is derived across active facility rows and checked inside this
 * transaction; the status write commits in the same caller transaction.
 */
export async function reserveCredit(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    hotelId: string;
    amount: number;
    orderId: string;
    actorId: string;
    actorRole: string;
  },
): Promise<{ reserved: true; idempotent: boolean; usedAfter: number; limit: number; reservationId: string }> {
  const { tenantId, hotelId, amount, orderId } = params;
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("PO_AMOUNT_INVALID");

  // Serialize every commitment draw and release for this facility, as well as
  // retries for one order. A hotel facility is a shared capacity resource, so
  // two different order IDs must not derive independent lock keys.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`credit-line:${tenantId}:${hotelId}`}, 0))`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderId}, 0))`;

  const prior = await tx.creditReservation.findUnique({
    where: { orderId },
    select: { id: true, tenantId: true, hotelId: true, amount: true, releasedAmount: true, status: true },
  });
  if (prior) {
    if (prior.tenantId !== tenantId || prior.hotelId !== hotelId) throw new Error("CREDIT_RESERVATION_SCOPE_MISMATCH");
    if (prior.status === "RELEASED" || Number(prior.releasedAmount) >= Number(prior.amount)) {
      throw new Error("CREDIT_RESERVATION_RELEASED");
    }
    const facility = await availableInTransaction(tx, { tenantId, hotelId });
    return {
      reserved: true,
      idempotent: true,
      usedAfter: facility.committed,
      limit: facility.limit,
      reservationId: prior.id,
    };
  }

  const facility = await availableInTransaction(tx, { tenantId, hotelId });
  if (amount > facility.available) throw new Error("CREDIT_LINE_EXCEEDED");

  const reservation = await tx.creditReservation.create({
    data: {
      tenantId,
      hotelId,
      orderId,
      creditLineId: facility.creditLineId,
      amount,
      status: "ACTIVE",
    },
    select: { id: true },
  });

  return {
    reserved: true,
    idempotent: false,
    usedAfter: facility.committed + amount,
    limit: facility.limit,
    reservationId: reservation.id,
  };
}

/**
 * Release an order's active commitment exactly once. Safe to call on every
 * rejected/cancelled retry: the row is locked, the remaining amount is derived,
 * and only the unreleased portion is changed.
 */
export async function releaseCredit(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    hotelId: string;
    orderId: string;
    actorId: string;
    actorRole: string;
    reason: string;
  },
): Promise<{ released: boolean; amount: number; reservationId: string | null }> {
  const { tenantId, hotelId, orderId, reason } = params;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`credit-line:${tenantId}:${hotelId}`}, 0))`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderId}, 0))`;
  const reservation = await tx.creditReservation.findUnique({
    where: { orderId },
    select: { id: true, tenantId: true, hotelId: true, amount: true, releasedAmount: true, status: true },
  });
  if (!reservation) return { released: false, amount: 0, reservationId: null };
  if (reservation.tenantId !== tenantId || reservation.hotelId !== hotelId) throw new Error("CREDIT_RESERVATION_SCOPE_MISMATCH");

  const remaining = Math.max(0, Number(reservation.amount) - Number(reservation.releasedAmount));
  if (remaining === 0 || reservation.status === "RELEASED") {
    return { released: false, amount: 0, reservationId: reservation.id };
  }

  await tx.creditReservation.update({
    where: { id: reservation.id },
    data: {
      releasedAmount: { increment: remaining },
      status: "RELEASED",
      releasedAt: new Date(),
    },
  });
  await appendAuditEntry({
    entityName: "CREDIT_LINE",
    entityId: reservation.id,
    actionType: "CREDIT_APPLIED",
    tenantId,
    actorId: params.actorId,
    actorRole: params.actorRole,
    changes: { orderId, reservationId: reservation.id, released: remaining, reason },
  }, tx);
  return { released: true, amount: remaining, reservationId: reservation.id };
}

/**
 * Release a partial principal amount from an order's active commitment.
 * This is the bridge from a provider settlement/credit note to the reservation
 * ledger; it never decrements below zero and is idempotent at zero remaining.
 */
export async function releaseCreditPrincipal(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    hotelId: string;
    orderId: string;
    principalAmount: number;
    actorId: string;
    actorRole: string;
    reason: string;
  },
): Promise<{ released: boolean; amount: number; remaining: number; reservationId: string | null }> {
  const { tenantId, hotelId, orderId, principalAmount, reason } = params;
  if (!Number.isFinite(principalAmount) || principalAmount < 0) throw new Error("PRINCIPAL_AMOUNT_INVALID");
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`credit-line:${tenantId}:${hotelId}`}, 0))`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderId}, 0))`;
  const reservation = await tx.creditReservation.findUnique({
    where: { orderId },
    select: { id: true, tenantId: true, hotelId: true, amount: true, releasedAmount: true, status: true },
  });
  if (!reservation) return { released: false, amount: 0, remaining: 0, reservationId: null };
  if (reservation.tenantId !== tenantId || reservation.hotelId !== hotelId) throw new Error("CREDIT_RESERVATION_SCOPE_MISMATCH");
  const activeRemaining = Math.max(0, Number(reservation.amount) - Number(reservation.releasedAmount));
  const amount = Math.min(principalAmount, activeRemaining);
  if (amount <= 0 || reservation.status === "RELEASED") {
    return { released: false, amount: 0, remaining: activeRemaining, reservationId: reservation.id };
  }
  const remaining = activeRemaining - amount;
  await tx.creditReservation.update({
    where: { id: reservation.id },
    data: {
      releasedAmount: { increment: amount },
      ...(remaining <= 0.005 ? { status: "RELEASED", releasedAt: new Date() } : {}),
    },
  });
  await appendAuditEntry({
    entityName: "CREDIT_LINE",
    entityId: reservation.id,
    actionType: "CREDIT_APPLIED",
    tenantId,
    actorId: params.actorId,
    actorRole: params.actorRole,
    changes: { orderId, reservationId: reservation.id, released: amount, remaining, reason },
  }, tx);
  return { released: true, amount, remaining, reservationId: reservation.id };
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