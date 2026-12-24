/**
 * Accounts Payable lifecycle (G-02).
 *
 * Additive layer on Invoice + accepted GRN value + Payments + CreditNotes +
 * JournalEntry. States are explicit and never conflated:
 *   invoice received          → Invoice exists (DRAFT/…)
 *   invoice validated         → Payable.validationStatus MATCHED / DISCREPANCY
 *   payable approved          → Payable.status APPROVED (finance approver recorded)
 *   payment initiated         → NOT represented here (no payment gateway route)
 *   payment confirmed         → Payment.status = PAID with a recorded paidAt
 *   reconciled                → reconcilePayable derives PAID / PARTIALLY_PAID
 *                               from confirmed payments + issued credit notes
 *
 * No payment is ever initiated or marked paid by this module; it only reflects
 * externally recorded Payment/CreditNote rows. Idempotent by invoiceId.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";

export const PAYABLE_APPROVER_ROLES = new Set(["OWNER", "REGIONAL_GM", "FINANCIAL_CONTROLLER"]);
export const PAYABLE_READ_ROLES = new Set(["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"]);

const round2 = (value: number): number => Math.round(value * 100) / 100;

export type AcceptedReceiptLine = { acceptedQuantity: number; unitPrice: number };

/** Accepted GRN value: Σ acceptedQuantity × agreed unit price (credit price when present). */
export function computeAcceptedGrnValue(lines: AcceptedReceiptLine[]): number {
  return round2(lines.reduce((sum, line) => sum + Math.max(0, Number(line.acceptedQuantity) || 0) * Math.max(0, Number(line.unitPrice) || 0), 0));
}

export type InvoiceMatchResult =
  | { matched: true; difference: 0; reason: null }
  | { matched: false; difference: number | null; reason: string };

/**
 * Invoice basis vs accepted receipts. A missing accepted receipt or a
 * difference beyond tolerance (default 0.01) holds the payable as ON_HOLD.
 */
export function classifyInvoiceMatch(params: {
  invoiceSubtotal: number;
  acceptedGrnValue: number | null;
  receiptLineCount: number;
  tolerance?: number;
}): InvoiceMatchResult {
  const tolerance = params.tolerance ?? 0.01;
  if (params.receiptLineCount === 0 || params.acceptedGrnValue == null) {
    return { matched: false, difference: null, reason: "No accepted goods receipt exists for this order; invoice cannot be matched." };
  }
  const difference = round2(params.invoiceSubtotal - params.acceptedGrnValue);
  if (Math.abs(difference) <= tolerance) return { matched: true, difference: 0, reason: null };
  return {
    matched: false,
    difference,
    reason: `Invoice subtotal ${params.invoiceSubtotal.toFixed(2)} differs from accepted GRN value ${params.acceptedGrnValue.toFixed(2)} by ${difference.toFixed(2)}.`,
  };
}

export type PayableSettlementStatus = "APPROVED" | "PARTIALLY_PAID" | "PAID";

/**
 * Derive settlement status from confirmed payments plus issued credit notes.
 * Only externally confirmed Payment rows (status PAID + paidAt) count.
 */
export function derivePayablePaymentState(input: {
  approvedAmount: number;
  confirmedPaidAmount: number;
  creditNoteAmount: number;
}): { status: PayableSettlementStatus; remaining: number; settled: number } {
  const approved = Math.max(0, round2(input.approvedAmount));
  const settled = round2(Math.max(0, input.confirmedPaidAmount) + Math.max(0, input.creditNoteAmount));
  const remaining = Math.max(0, round2(approved - settled));
  if (approved > 0 && settled >= approved - 0.01) return { status: "PAID", remaining: 0, settled };
  if (input.confirmedPaidAmount > 0) return { status: "PARTIALLY_PAID", remaining, settled };
  return { status: "APPROVED", remaining, settled };
}

export type PayableActionResult =
  | { ok: true; payable: Awaited<ReturnType<typeof prisma.payable.create>>; idempotent?: boolean; reconciliation?: { confirmedPaidAmount: number; creditNoteAmount: number; remaining: number; evidence: string[] } }
  | { ok: false; status: number; error: string; detail?: string };

export async function createPayableForInvoice(input: {
  tenantId: string;
  invoiceId: string;
  actorId: string;
  actorRole: string;
  idempotencyKey?: string | null;
}): Promise<PayableActionResult> {
  const invoice = await prisma.invoice.findFirst({
    where: { id: input.invoiceId, tenantId: input.tenantId, deletedAt: null },
    select: { id: true, orderId: true, hotelId: true, supplierId: true, currency: true, subtotal: true, vatAmount: true, total: true, dueDate: true, status: true },
  });
  if (!invoice) return { ok: false, status: 404, error: "INVOICE_NOT_FOUND" };

  const existing = await prisma.payable.findUnique({ where: { invoiceId: invoice.id } });
  if (existing) {
    if (existing.tenantId !== input.tenantId) return { ok: false, status: 404, error: "INVOICE_NOT_FOUND" };
    return { ok: true, payable: existing, idempotent: true };
  }

  const [order, grns] = await Promise.all([
    prisma.order.findFirst({
      where: { id: invoice.orderId, tenantId: input.tenantId, deletedAt: null },
      select: { id: true, items: { where: { deletedAt: null }, select: { id: true, creditPrice: true, unitPrice: true } } },
    }),
    prisma.goodsReceiptNote.findMany({
      where: { orderId: invoice.orderId, tenantId: input.tenantId, deletedAt: null, status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
      select: { id: true, status: true, lineItems: { select: { orderItemId: true, acceptedQuantity: true } } },
    }),
  ]);
  if (!order) return { ok: false, status: 409, error: "ORDER_NOT_FOUND_FOR_INVOICE" };

  const priceByOrderItem = new Map(order.items.map((item) => [item.id, Number(item.creditPrice ?? item.unitPrice ?? 0)]));
  const receiptLines: AcceptedReceiptLine[] = [];
  for (const grn of grns) {
    for (const line of grn.lineItems) {
      const unitPrice = priceByOrderItem.get(line.orderItemId);
      if (unitPrice == null) continue;
      receiptLines.push({ acceptedQuantity: line.acceptedQuantity, unitPrice });
    }
  }
  const acceptedGrnValue = receiptLines.length ? computeAcceptedGrnValue(receiptLines) : null;
  const match = classifyInvoiceMatch({
    invoiceSubtotal: Number(invoice.subtotal ?? 0),
    acceptedGrnValue,
    receiptLineCount: receiptLines.length,
  });
  const status = match.matched ? "PENDING_APPROVAL" : "ON_HOLD";
  const validationStatus = match.matched ? "MATCHED" : "DISCREPANCY";
  const invoiceSubtotal = round2(Number(invoice.subtotal ?? 0));
  const invoiceTax = round2(Number(invoice.vatAmount ?? 0));
  const invoiceTotal = round2(Number(invoice.total ?? 0));

  try {
    const payable = await prisma.$transaction(async (tx) => {
      const created = await tx.payable.create({
        data: {
          tenantId: input.tenantId,
          hotelId: invoice.hotelId,
          supplierId: invoice.supplierId,
          orderId: invoice.orderId,
          invoiceId: invoice.id,
          currency: invoice.currency,
          invoiceSubtotal,
          invoiceTax,
          invoiceTotal,
          acceptedGrnValue: acceptedGrnValue == null ? null : acceptedGrnValue,
          status,
          validationStatus,
          discrepancyReason: match.reason,
          dueDate: invoice.dueDate,
          idempotencyKey: input.idempotencyKey ?? null,
        },
      });
      await appendAuditEntry({
        entityName: "INVOICE",
        entityId: invoice.id,
        actionType: "STATUS_CHANGED",
        tenantId: input.tenantId,
        actorId: input.actorId,
        actorRole: input.actorRole,
        changes: {
          kind: "PAYABLE_CREATED",
          payableId: created.id,
          validationStatus,
          status,
          acceptedGrnValue,
          invoiceSubtotal,
          invoiceTotal,
          discrepancyReason: match.reason,
        },
      }, tx);
      return created;
    });
    return { ok: true, payable };
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const raced = await prisma.payable.findUnique({ where: { invoiceId: invoice.id } });
      if (raced && raced.tenantId === input.tenantId) return { ok: true, payable: raced, idempotent: true };
    }
    throw error;
  }
}

export async function approvePayable(input: {
  payableId: string;
  tenantId: string;
  hotelId?: string | null;
  actorId: string;
  actorRole: string;
  note?: string | null;
}): Promise<PayableActionResult> {
  const payable = await prisma.payable.findFirst({
    where: { id: input.payableId, tenantId: input.tenantId, deletedAt: null, ...(input.hotelId ? { hotelId: input.hotelId } : {}) },
  });
  if (!payable) return { ok: false, status: 404, error: "PAYABLE_NOT_FOUND" };
  if (["APPROVED", "PARTIALLY_PAID", "PAID"].includes(payable.status)) {
    return { ok: true, payable, idempotent: true };
  }
  if (payable.status !== "PENDING_APPROVAL") {
    return { ok: false, status: 409, error: "PAYABLE_NOT_APPROVABLE", detail: payable.status === "ON_HOLD" ? "Payable is on hold due to invoice/receipt discrepancy; resolve the discrepancy before approval." : `Payable status ${payable.status} cannot be approved.` };
  }
  const approvedAmount = round2(Number(payable.invoiceTotal) - Number(payable.creditNoteAmount ?? 0));
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.payable.update({
      where: { id: payable.id },
      data: {
        status: "APPROVED",
        approvedAmount,
        approvedById: input.actorId,
        approvedAt: new Date(),
        approvalNote: input.note ?? null,
      },
    });
    await appendAuditEntry({
      entityName: "INVOICE",
      entityId: payable.invoiceId,
      actionType: "APPROVED",
      tenantId: input.tenantId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      changes: { kind: "PAYABLE_APPROVED", payableId: payable.id, approvedAmount, from: payable.status, to: "APPROVED", note: input.note ?? null },
    }, tx);
    return result;
  });
  return { ok: true, payable: updated };
}

export async function reconcilePayable(input: {
  payableId: string;
  tenantId: string;
  hotelId?: string | null;
  actorId: string;
  actorRole: string;
}): Promise<PayableActionResult> {
  const payable = await prisma.payable.findFirst({
    where: { id: input.payableId, tenantId: input.tenantId, deletedAt: null, ...(input.hotelId ? { hotelId: input.hotelId } : {}) },
  });
  if (!payable) return { ok: false, status: 404, error: "PAYABLE_NOT_FOUND" };

  const [payments, creditNotes] = await Promise.all([
    prisma.payment.findMany({
      where: { invoiceId: payable.invoiceId, tenantId: input.tenantId, status: "PAID", paidAt: { not: null }, deletedAt: null },
      select: { id: true, amount: true, paidAt: true, referenceCode: true },
    }),
    prisma.creditNote.findMany({
      where: { invoiceId: payable.invoiceId, tenantId: input.tenantId, status: "ISSUED" },
      select: { id: true, amount: true, status: true },
    }),
  ]);
  const confirmedPaidAmount = round2(payments.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0));
  const creditNoteAmount = round2(creditNotes.reduce((sum, note) => sum + Number(note.amount ?? 0), 0));
  const evidence = [
    `Confirmed payments (status PAID with paidAt): ${payments.length} record(s), ${confirmedPaidAmount.toFixed(2)}.`,
    `Issued credit notes: ${creditNotes.length} record(s), ${creditNoteAmount.toFixed(2)}.`,
  ];

  if (!["APPROVED", "PARTIALLY_PAID", "PAID"].includes(payable.status)) {
    return {
      ok: true,
      payable,
      reconciliation: {
        confirmedPaidAmount,
        creditNoteAmount,
        remaining: round2(Math.max(0, Number(payable.invoiceTotal) - confirmedPaidAmount - creditNoteAmount)),
        evidence: [...evidence, "Payable is not approved yet; settlement state is not updated by reconciliation."],
      },
    };
  }

  const approvedAmount = Number(payable.approvedAmount ?? Number(payable.invoiceTotal) - Number(payable.creditNoteAmount ?? 0));
  const state = derivePayablePaymentState({ approvedAmount, confirmedPaidAmount, creditNoteAmount });
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.payable.update({
      where: { id: payable.id },
      data: { paidAmount: confirmedPaidAmount, creditNoteAmount, status: state.status },
    });
    await appendAuditEntry({
      entityName: "INVOICE",
      entityId: payable.invoiceId,
      actionType: "STATUS_CHANGED",
      tenantId: input.tenantId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      changes: { kind: "PAYABLE_RECONCILED", payableId: payable.id, from: payable.status, to: state.status, confirmedPaidAmount, creditNoteAmount, remaining: state.remaining },
    }, tx);
    return result;
  });
  return {
    ok: true,
    payable: updated,
    reconciliation: {
      confirmedPaidAmount,
      creditNoteAmount,
      remaining: state.remaining,
      evidence: [...evidence, `Payable reconciled to ${state.status}; remaining ${state.remaining.toFixed(2)}.`],
    },
  };
}

export async function listPayables(params: { tenantId: string; hotelId?: string | null; status?: string | null }) {
  return prisma.payable.findMany({
    where: {
      tenantId: params.tenantId,
      deletedAt: null,
      ...(params.hotelId ? { hotelId: params.hotelId } : {}),
      ...(params.status ? { status: params.status as Prisma.EnumPayableStatusFilter["equals"] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}
