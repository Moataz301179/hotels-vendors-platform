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
 * Invoice basis vs accepted receipts. The supplier invoice basis is the
 * locked order subtotal including delivery (merchandise + shipping), matching
 * the invoice submission rule; accepted GRN value is merchandise only. A
 * missing accepted receipt or a difference beyond tolerance (default 0.01)
 * holds the payable as ON_HOLD.
 */
export function classifyInvoiceMatch(params: {
  invoiceSubtotal: number;
  acceptedGrnValue: number | null;
  receiptLineCount: number;
  shippingCost?: number;
  tolerance?: number;
}): InvoiceMatchResult {
  const tolerance = params.tolerance ?? 0.01;
  if (params.receiptLineCount === 0 || params.acceptedGrnValue == null) {
    return { matched: false, difference: null, reason: "No accepted goods receipt exists for this order; invoice cannot be matched." };
  }
  const shippingCost = round2(Math.max(0, Number(params.shippingCost ?? 0)));
  const billingBasis = round2(params.acceptedGrnValue + shippingCost);
  const difference = round2(params.invoiceSubtotal - billingBasis);
  if (Math.abs(difference) <= tolerance) return { matched: true, difference: 0, reason: null };
  return {
    matched: false,
    difference,
    reason: shippingCost > 0
      ? `Invoice subtotal ${params.invoiceSubtotal.toFixed(2)} differs from accepted GRN value ${params.acceptedGrnValue.toFixed(2)} plus delivery ${shippingCost.toFixed(2)} by ${difference.toFixed(2)}.`
      : `Invoice subtotal ${params.invoiceSubtotal.toFixed(2)} differs from accepted GRN value ${params.acceptedGrnValue.toFixed(2)} by ${difference.toFixed(2)}.`,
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

/**
 * Evaluate an invoice subtotal against the order's accepted receipts and
 * locked delivery cost. Shared by initial payable creation and revalidation
 * so both paths apply the exact same match rule.
 */
async function evaluateInvoiceAgainstReceipts(params: { tenantId: string; orderId: string; invoiceSubtotal: number }) {
  const [order, grns] = await Promise.all([
    prisma.order.findFirst({
      where: { id: params.orderId, tenantId: params.tenantId, deletedAt: null },
      select: { id: true, shippingCost: true, items: { where: { deletedAt: null }, select: { id: true, creditPrice: true, unitPrice: true } } },
    }),
    prisma.goodsReceiptNote.findMany({
      where: { orderId: params.orderId, tenantId: params.tenantId, deletedAt: null, status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
      select: { id: true, status: true, lineItems: { select: { orderItemId: true, acceptedQuantity: true } } },
    }),
  ]);
  if (!order) return null;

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
  const shippingCost = round2(Math.max(0, Number(order.shippingCost ?? 0)));
  const match = classifyInvoiceMatch({
    invoiceSubtotal: params.invoiceSubtotal,
    acceptedGrnValue,
    receiptLineCount: receiptLines.length,
    shippingCost,
  });
  return { acceptedGrnValue, shippingCost, receiptLines, match };
}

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

  const basis = await evaluateInvoiceAgainstReceipts({
    tenantId: input.tenantId,
    orderId: invoice.orderId,
    invoiceSubtotal: Number(invoice.subtotal ?? 0),
  });
  if (!basis) return { ok: false, status: 409, error: "ORDER_NOT_FOUND_FOR_INVOICE" };
  const { acceptedGrnValue, match } = basis;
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
          shippingCost: basis.shippingCost,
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

/**
 * Re-run the invoice-to-receipt match for a pre-approval payable. Used after
 * receipts change (for example a partial delivery completes) or after a
 * discrepancy hold. It never approves a payable; a matched result only moves
 * the record to PENDING_APPROVAL for the normal approver gate.
 */
export async function revalidatePayable(input: {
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
  if (!["ON_HOLD", "PENDING_APPROVAL"].includes(payable.status)) {
    return { ok: false, status: 409, error: "PAYABLE_NOT_REVALIDATABLE", detail: `Payable status ${payable.status} is past the pre-approval match stage.` };
  }

  const invoice = await prisma.invoice.findFirst({
    where: { id: payable.invoiceId, tenantId: input.tenantId, deletedAt: null },
    select: { id: true, subtotal: true },
  });
  if (!invoice) return { ok: false, status: 404, error: "INVOICE_NOT_FOUND" };

  const basis = await evaluateInvoiceAgainstReceipts({
    tenantId: input.tenantId,
    orderId: payable.orderId,
    invoiceSubtotal: Number(invoice.subtotal ?? 0),
  });
  if (!basis) return { ok: false, status: 409, error: "ORDER_NOT_FOUND_FOR_INVOICE" };

  const nextStatus = basis.match.matched ? "PENDING_APPROVAL" : "ON_HOLD";
  const nextValidation = basis.match.matched ? "MATCHED" : "DISCREPANCY";
  const nextReason = basis.match.reason;
  const priorAccepted = payable.acceptedGrnValue == null ? null : round2(Number(payable.acceptedGrnValue));
  const unchanged =
    payable.status === nextStatus &&
    payable.validationStatus === nextValidation &&
    (payable.discrepancyReason ?? null) === (nextReason ?? null) &&
    priorAccepted === basis.acceptedGrnValue;
  if (unchanged) return { ok: true, payable, idempotent: true };

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.payable.update({
      where: { id: payable.id },
      data: {
        status: nextStatus,
        validationStatus: nextValidation,
        discrepancyReason: nextReason,
        acceptedGrnValue: basis.acceptedGrnValue,
      },
    });
    await appendAuditEntry({
      entityName: "INVOICE",
      entityId: payable.invoiceId,
      actionType: "STATUS_CHANGED",
      tenantId: input.tenantId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      changes: {
        kind: "PAYABLE_REVALIDATED",
        payableId: payable.id,
        fromStatus: payable.status,
        toStatus: nextStatus,
        fromValidation: payable.validationStatus,
        toValidation: nextValidation,
        acceptedGrnValue: basis.acceptedGrnValue,
        shippingCost: basis.shippingCost,
        discrepancyReason: nextReason,
      },
    }, tx);
    return result;
  });
  return { ok: true, payable: updated, idempotent: false };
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

export type PayableListFilters = {
  tenantId: string;
  hotelId?: string | null;
  status?: string | null;
  q?: string | null;
  due?: "overdue" | "due_7d" | "all" | null;
  take?: number;
  skip?: number;
};

export async function listPayables(params: PayableListFilters) {
  const take = Math.min(100, Math.max(1, params.take ?? 50));
  const skip = Math.max(0, params.skip ?? 0);
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const where: Prisma.PayableWhereInput = {
    tenantId: params.tenantId,
    deletedAt: null,
    ...(params.hotelId ? { hotelId: params.hotelId } : {}),
    ...(params.status ? { status: params.status as Prisma.EnumPayableStatusFilter["equals"] } : {}),
    ...(params.due === "overdue"
      ? { dueDate: { lt: now }, status: { in: ["PENDING_APPROVAL", "APPROVED", "ON_HOLD", "PARTIALLY_PAID"] } }
      : params.due === "due_7d"
        ? { dueDate: { gte: now, lte: in7 }, status: { in: ["PENDING_APPROVAL", "APPROVED", "ON_HOLD", "PARTIALLY_PAID"] } }
        : {}),
  };
  const q = params.q?.trim();
  if (q) {
    const matchingInvoices = await prisma.invoice.findMany({
      where: { tenantId: params.tenantId, invoiceNumber: { contains: q, mode: "insensitive" } },
      select: { id: true },
      take: 50,
    });
    const matchingOrders = await prisma.order.findMany({
      where: { tenantId: params.tenantId, orderNumber: { contains: q, mode: "insensitive" } },
      select: { id: true },
      take: 50,
    });
    const matchingSuppliers = await prisma.supplier.findMany({
      where: { name: { contains: q, mode: "insensitive" } },
      select: { id: true },
      take: 50,
    });
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { invoiceId: { contains: q, mode: "insensitive" } },
      { orderId: { contains: q, mode: "insensitive" } },
      { supplierId: { contains: q, mode: "insensitive" } },
      ...(matchingInvoices.length ? [{ invoiceId: { in: matchingInvoices.map((i) => i.id) } }] : []),
      ...(matchingOrders.length ? [{ orderId: { in: matchingOrders.map((o) => o.id) } }] : []),
      ...(matchingSuppliers.length ? [{ supplierId: { in: matchingSuppliers.map((s) => s.id) } }] : []),
    ];
  }
  const [rows, total] = await Promise.all([
    prisma.payable.findMany({
      where,
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
      take,
      skip,
    }),
    prisma.payable.count({ where }),
  ]);

  const invoiceIds = [...new Set(rows.map((r) => r.invoiceId))];
  const supplierIds = [...new Set(rows.map((r) => r.supplierId))];
  const hotelIds = [...new Set(rows.map((r) => r.hotelId))];
  const orderIds = [...new Set(rows.map((r) => r.orderId))];
  const [invoices, suppliers, hotels, orders] = await Promise.all([
    invoiceIds.length ? prisma.invoice.findMany({ where: { id: { in: invoiceIds }, tenantId: params.tenantId }, select: { id: true, invoiceNumber: true, status: true, issueDate: true, dueDate: true, total: true, netPayable: true, currency: true, orderId: true } }) : Promise.resolve([]),
    supplierIds.length ? prisma.supplier.findMany({ where: { id: { in: supplierIds } }, select: { id: true, name: true } }) : Promise.resolve([]),
    hotelIds.length ? prisma.hotel.findMany({ where: { id: { in: hotelIds } }, select: { id: true, name: true } }) : Promise.resolve([]),
    orderIds.length ? prisma.order.findMany({ where: { id: { in: orderIds }, tenantId: params.tenantId }, select: { id: true, orderNumber: true, status: true } }) : Promise.resolve([]),
  ]);
  const invById = new Map(invoices.map((i) => [i.id, i]));
  const supplierById = new Map(suppliers.map((s) => [s.id, s]));
  const hotelById = new Map(hotels.map((h) => [h.id, h]));
  const orderById = new Map(orders.map((o) => [o.id, o]));

  const payables = rows.map((p) => ({
    ...p,
    invoice: invById.get(p.invoiceId) ?? null,
    supplier: supplierById.get(p.supplierId) ?? null,
    hotel: hotelById.get(p.hotelId) ?? null,
    order: orderById.get(p.orderId) ?? null,
  }));

  const openWhere: Prisma.PayableWhereInput = { ...where, status: { notIn: ["PAID", "CANCELLED"] as unknown as Prisma.EnumPayableStatusFilter["notIn"] } };
  const [outstandingAgg, overdueCount, onHoldCount, pendingApprovalCount] = await Promise.all([
    prisma.payable.aggregate({
      where: openWhere,
      _sum: { invoiceTotal: true, paidAmount: true, creditNoteAmount: true },
    }),
    prisma.payable.count({ where: { ...where, dueDate: { lt: now }, status: { in: ["PENDING_APPROVAL", "APPROVED", "ON_HOLD", "PARTIALLY_PAID"] as unknown as Prisma.EnumPayableStatusFilter["in"] } } }),
    prisma.payable.count({ where: { ...where, status: "ON_HOLD" as unknown as Prisma.EnumPayableStatusFilter["equals"] } }),
    prisma.payable.count({ where: { ...where, status: "PENDING_APPROVAL" as unknown as Prisma.EnumPayableStatusFilter["equals"] } }),
  ]);
  const outstandingAmount = round2(Math.max(0, Number(outstandingAgg._sum.invoiceTotal ?? 0) - Number(outstandingAgg._sum.paidAmount ?? 0) - Number(outstandingAgg._sum.creditNoteAmount ?? 0)));
  const summary = { total, outstandingAmount, overdueCount, onHoldCount, pendingApprovalCount };
  return { payables, total, take, skip, summary };
}

export async function getPayableDetail(params: { payableId: string; tenantId: string; hotelId?: string | null }) {
  const payable = await prisma.payable.findFirst({
    where: { id: params.payableId, tenantId: params.tenantId, deletedAt: null, ...(params.hotelId ? { hotelId: params.hotelId } : {}) },
  });
  if (!payable) return null;

  const [invoice, supplier, hotel, order, payments, creditNotes, auditEntries, orderForLines, grns] = await Promise.all([
    prisma.invoice.findFirst({ where: { id: payable.invoiceId, tenantId: params.tenantId }, select: { id: true, invoiceNumber: true, status: true, etaStatus: true, issueDate: true, dueDate: true, subtotal: true, vatAmount: true, total: true, netPayable: true, currency: true, orderId: true } }),
    prisma.supplier.findFirst({ where: { id: payable.supplierId }, select: { id: true, name: true } }),
    prisma.hotel.findFirst({ where: { id: payable.hotelId }, select: { id: true, name: true } }),
    prisma.order.findFirst({ where: { id: payable.orderId, tenantId: params.tenantId }, select: { id: true, orderNumber: true, status: true, currency: true } }),
    prisma.payment.findMany({ where: { invoiceId: payable.invoiceId, tenantId: params.tenantId, deletedAt: null }, select: { id: true, paymentNumber: true, amount: true, currency: true, status: true, method: true, paidAt: true, referenceCode: true, createdAt: true }, orderBy: { createdAt: "desc" } }),
    prisma.creditNote.findMany({ where: { invoiceId: payable.invoiceId, tenantId: params.tenantId }, select: { id: true, number: true, amount: true, currency: true, status: true, reason: true, createdAt: true }, orderBy: { createdAt: "desc" } }),
    prisma.auditLog.findMany({ where: { tenantId: params.tenantId, entityId: { in: [payable.invoiceId, payable.id] } }, select: { id: true, actionType: true, actorId: true, actorRole: true, changes: true, createdAt: true, entityName: true, entityId: true }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.order.findFirst({
      where: { id: payable.orderId, tenantId: params.tenantId, deletedAt: null },
      select: { items: { where: { deletedAt: null }, select: { id: true, quantity: true, creditPrice: true, unitPrice: true, product: { select: { sku: true, name: true } } } } },
    }),
    prisma.goodsReceiptNote.findMany({
      where: { orderId: payable.orderId, tenantId: params.tenantId, deletedAt: null, status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
      select: { id: true, grnNumber: true, status: true, lineItems: { select: { orderItemId: true, orderedQuantity: true, receivedQuantity: true, acceptedQuantity: true, rejectedQuantity: true } } },
    }),
  ]);

  // Line-level evidence for the invoice-to-receipt match: accepted GRN quantities
  // valued at the agreed order-item unit price (same basis as payable validation).
  const itemByOrderItem = new Map((orderForLines?.items ?? []).map((item) => [item.id, item]));
  const receiptLines = grns.flatMap((grn) => grn.lineItems.map((line) => {
    const item = itemByOrderItem.get(line.orderItemId);
    const unitPrice = Number(item?.creditPrice ?? item?.unitPrice ?? 0);
    return {
      grnNumber: grn.grnNumber,
      sku: item?.product.sku ?? null,
      productName: item?.product.name ?? null,
      orderedQuantity: line.orderedQuantity,
      receivedQuantity: line.receivedQuantity,
      acceptedQuantity: line.acceptedQuantity,
      rejectedQuantity: line.rejectedQuantity,
      unitPrice,
      acceptedValue: round2(line.acceptedQuantity * unitPrice),
    };
  }));

  const confirmedPaidAmount = round2(payments.filter((p) => p.status === "PAID" && p.paidAt).reduce((sum, p) => sum + Number(p.amount ?? 0), 0));
  const creditNoteAmount = round2(creditNotes.filter((n) => n.status === "ISSUED").reduce((sum, n) => sum + Number(n.amount ?? 0), 0));
  const approvedAmount = Number(payable.approvedAmount ?? Number(payable.invoiceTotal) - Number(payable.creditNoteAmount ?? 0));
  const remaining = round2(Math.max(0, approvedAmount - confirmedPaidAmount - creditNoteAmount));

  return {
    ...payable,
    invoice,
    supplier,
    hotel,
    order,
    payments,
    creditNotes,
    auditEntries,
    receiptLines,
    reconciliation: {
      confirmedPaidAmount,
      creditNoteAmount,
      approvedAmount: round2(approvedAmount),
      remaining,
      evidence: [
        `Confirmed payments (status PAID with paidAt): ${payments.filter((p) => p.status === "PAID" && p.paidAt).length} record(s), ${confirmedPaidAmount.toFixed(2)}.`,
        `Issued credit notes: ${creditNotes.filter((n) => n.status === "ISSUED").length} record(s), ${creditNoteAmount.toFixed(2)}.`,
      ],
    },
  };
}
