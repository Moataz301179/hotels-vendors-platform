/**
 * 3-Way Matching Engine
 * Hotels Vendors Fintech Layer
 *
 * Compares PO (Order) ↔ GRN (Goods Receipt Note) ↔ Invoice
 * to validate that what was ordered, received, and billed are consistent.
 *
 * Matching is fail-closed: missing evidence is never reported as MATCHED, and
 * invoice line detail is not fabricated when the schema stores no invoice lines.
 */

import { prisma } from "@/lib/prisma";

export type MatchStatus =
  | "MATCHED"
  | "QTY_MISMATCH"
  | "PRICE_MISMATCH"
  | "AMOUNT_MISMATCH"
  | "PARTIAL_MATCH"
  | "NO_GRN"
  | "NO_INVOICE"
  | "BLOCKED";

export interface LineItemMatch {
  orderItemId: string;
  productName: string;
  sku: string | null;
  orderedQty: number;
  receivedQty: number;
  invoicedQty: number | null;
  poUnitPrice: number;
  invoiceUnitPrice: number | null;
  quantityMatch: boolean | null;
  priceMatch: boolean | null;
  variancePercent: number | null;
  notes: string[];
}

export interface MatchResult {
  orderId: string;
  orderNumber: string;
  grnId: string | null;
  grnNumber: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  etaCleared: boolean;
  status: MatchStatus;
  reason: string | null;
  lineItems: LineItemMatch[];
  summary: {
    totalPOAmount: number;
    totalGRNAccepted: number;
    totalInvoiceAmount: number | null;
    varianceAmount: number | null;
    matchRate: number | null;
  };
  matchedAt: Date;
}

type MatchDb = Pick<typeof prisma, "order" | "goodsReceiptNote" | "invoice">;
type MatchOptions = {
  db?: MatchDb;
  /** When provided, the match must stay inside this tenant. */
  tenantId?: string;
  /** When provided, compare against this specific invoice instead of the latest. */
  invoiceId?: string;
  /** Extra status gate when callers only want eligible ETA-cleared invoices. */
  requireEtaCleared?: boolean;
};

/** Quantity tolerance: 5% variance allowed between ordered and received. */
const QTY_TOLERANCE_PERCENT = 5;

function minorAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace("-", "").split(".");
  const magnitude = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(magnitude)) return null;
  return negative ? -magnitude : magnitude;
}

export async function performThreeWayMatch(orderId: string, options: MatchOptions = {}): Promise<MatchResult> {
  const db = options.db ?? prisma;
  const order = await db.order.findFirst({
    where: { id: orderId, ...(options.tenantId ? { tenantId: options.tenantId } : {}) },
    include: {
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });

  if (!order) throw new Error(`Order ${orderId} not found`);

  const grn = await db.goodsReceiptNote.findFirst({
    where: { orderId, ...(options.tenantId ? { tenantId: options.tenantId } : {}), status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
    include: { lineItems: true },
    orderBy: { createdAt: "desc" },
  });

  const invoice = await db.invoice.findFirst({
    where: {
      orderId,
      ...(options.tenantId ? { tenantId: options.tenantId } : {}),
      ...(options.invoiceId ? { id: options.invoiceId } : {}),
      ...(options.requireEtaCleared ? { etaUuid: { not: null }, etaStatus: "ACCEPTED", digitalSignature: { not: null } } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  const lineItems: LineItemMatch[] = [];
  let totalPOAmount = 0;
  let totalGRNAccepted = 0;
  let matchedCount = 0;

  for (const orderItem of order.items) {
    const poQty = orderItem.quantity;
    const poUnitPrice = Number(orderItem.unitPrice ?? 0);
    totalPOAmount += poQty * poUnitPrice;
    const grnLine = grn?.lineItems.find((gl) => gl.orderItemId === orderItem.id);
    const receivedQty = grnLine?.receivedQuantity ?? 0;
    const acceptedQty = grnLine?.acceptedQuantity ?? 0;
    totalGRNAccepted += acceptedQty * poUnitPrice;

    const qtyVariance = Math.abs(poQty - receivedQty);
    const qtyVariancePercent = poQty > 0 ? (qtyVariance / poQty) * 100 : 0;
    const quantityMatch = qtyVariancePercent <= QTY_TOLERANCE_PERCENT;
    const notes: string[] = [];
    if (grn && !quantityMatch) {
      notes.push(`Qty variance: ${qtyVariancePercent.toFixed(1)}% (${poQty} ordered vs ${receivedQty} received)`);
    }

    if (quantityMatch) matchedCount += 1;
    lineItems.push({
      orderItemId: orderItem.id,
      productName: orderItem.product.name,
      sku: orderItem.product.sku,
      orderedQty: poQty,
      receivedQty: acceptedQty,
      // The invoice schema has no line items. Fabricating invoice qty/price
      // would be a false match; callers must treat this as missing evidence.
      invoicedQty: null,
      poUnitPrice,
      invoiceUnitPrice: null,
      quantityMatch: grn ? quantityMatch : null,
      priceMatch: null,
      variancePercent: grn ? qtyVariancePercent : null,
      notes,
    });
  }

  const invoiceTotalMinor = minorAmount(invoice?.total);
  const orderTotalMinor = minorAmount(order.total);
  const totalInvoiceAmount = invoiceTotalMinor === null ? null : invoiceTotalMinor / 100;
  const varianceAmount = invoiceTotalMinor === null || orderTotalMinor === null ? null : Math.abs(orderTotalMinor - invoiceTotalMinor) / 100;
  const matchRate = grn && lineItems.length > 0 ? (matchedCount / lineItems.length) * 100 : null;
  const amountMismatch = varianceAmount !== null ? varianceAmount > 0.01 : false;
  const qtyMismatch = lineItems.some((li) => li.quantityMatch === false);
  const etaCleared = Boolean(invoice?.etaStatus === "ACCEPTED" && invoice?.etaUuid && invoice?.digitalSignature);

  let status: MatchStatus;
  let reason: string | null = null;
  if (!invoice) {
    status = "NO_INVOICE";
    reason = "No invoice is on file for this order.";
  } else if (invoiceTotalMinor === null || orderTotalMinor === null) {
    status = "BLOCKED";
    reason = "Invoice or order amount is not a comparable value.";
  } else if (options.requireEtaCleared && !etaCleared) {
    status = "BLOCKED";
    reason = "The invoice is not ETA-cleared with a signed UUID.";
  } else if (amountMismatch) {
    status = "PRICE_MISMATCH";
    reason = "Invoice total does not match the order total.";
  } else if (!grn) {
    // GRN is operational evidence, not a payment requirement. An ETA-cleared,
    // amount-matched invoice is enough for payment/release.
    status = "PARTIAL_MATCH";
    reason = etaCleared
      ? "ETA-signed invoice matches the order total; goods receipt is not required for payment."
      : "Invoice total matches the order total; goods receipt and ETA clearance are still missing.";
  } else if (!qtyMismatch) {
    status = "PARTIAL_MATCH";
    reason = etaCleared
      ? "ETA-signed invoice and accepted GRN reconcile at order total/quantity; invoice line-item detail is unavailable, so a full 3-way match is not proven."
      : "PO and accepted GRN quantities reconcile and invoice total matches; ETA clearance or invoice line-item detail is still missing.";
  } else if (qtyMismatch) {
    status = "QTY_MISMATCH";
    reason = "Accepted goods receipt quantity does not reconcile with the order; payment remains governed by ETA-cleared invoice evidence.";
  } else {
    status = "AMOUNT_MISMATCH";
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    grnId: grn?.id ?? null,
    grnNumber: grn?.grnNumber ?? null,
    invoiceId: invoice?.id ?? null,
    invoiceNumber: invoice?.invoiceNumber ?? null,
    etaCleared,
    status,
    reason,
    lineItems,
    summary: {
      totalPOAmount,
      totalGRNAccepted,
      totalInvoiceAmount,
      varianceAmount,
      matchRate,
    },
    matchedAt: new Date(),
  };
}

/**
 * Check if payment can be released.
 * GRN is not required for payment: an ETA-signed, amount-matched invoice is enough.
 * GRN quantity mismatches remain visible and should be handled operationally.
 */
export function canReleasePayment(result: MatchResult): { allowed: boolean; reason?: string } {
  if (!result.invoiceId) return { allowed: false, reason: result.reason ?? "No invoice on file" };
  if (!result.etaCleared) return { allowed: false, reason: result.reason ?? "ETA-signed invoice UUID is required before payment." };
  if (result.summary.varianceAmount !== null && result.summary.varianceAmount > 0.01) {
    return { allowed: false, reason: result.reason ?? "Invoice total does not match the order total." };
  }
  if (result.status === "QTY_MISMATCH") {
    return { allowed: true, reason: result.reason ?? "Payment evidence is present; GRN quantity variance should be reviewed operationally." };
  }
  return { allowed: true, reason: result.reason ?? undefined };
}
