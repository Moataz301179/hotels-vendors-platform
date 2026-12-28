import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { classifyInvoiceMatch } from "@/lib/accounting/payables";
import { PILOT_CATEGORIES, dayRange, isoDay, pilotPropertyForActor, type PilotActor, type PilotCategory } from "./access";
import { syncPilotExceptions, type DerivedException } from "./exceptions";

/**
 * Pilot reconciliation close pack.
 *
 * One property, one period (optionally one category): every invoice in the
 * period — orders placed through the record and external supplier invoices
 * relayed from the money already spent — classified against PO, GRN and
 * payment state, with receipt gaps, human-marked exceptions and calculated
 * opportunities under a published methodology.
 *
 * Match rate is measured against PO-backed invoices (the invoices that have a
 * PO + GRN to match against); external invoices are the price baseline and are
 * shown as NO_PO, never counted as matched.
 */

export const MATCH_WITHIN_HOURS = 48;
export const PILOT_VARIANCE_THRESHOLD = 0.03;
export const PILOT_AMOUNT_TOLERANCE = 0.01;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const PRICE_VARIANCE_METHODOLOGY = "CALCULATED OPPORTUNITY — price variance: lines in the period are grouped by identical normalised item description and unit; the lowest observed unit price is the reference; every line above it is multiplied by its billed quantity and summed. Materiality threshold 3% (ADR-0002). No extrapolation beyond recorded lines.";
export const RECEIPT_GAP_METHODOLOGY = "CALCULATED OPPORTUNITY — receipt gap: ordered quantity minus accepted goods-receipt quantity, multiplied by the locked order unit price. The gap is a claim for credit or replacement, not an extrapolated saving.";

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const closePackQuerySchema = z.object({
  from: z.string().regex(DAY, "Period start must be YYYY-MM-DD.").optional(),
  to: z.string().regex(DAY, "Period end must be YYYY-MM-DD.").optional(),
  category: z.enum(["ALL", ...PILOT_CATEGORIES]).optional(),
});
export type ClosePackQuery = z.infer<typeof closePackQuerySchema>;

export type PackLine = {
  description: string;
  category: PilotCategory;
  unit: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  supplierName: string;
  invoiceNumber: string | null;
  date: string;
  currency: string;
  source: "HV" | "PILOT";
};

export type PackInvoiceStatus = "MATCHED" | "AMOUNT_VARIANCE" | "QTY_VARIANCE" | "NO_GRN" | "NO_PO";
export type PackPaymentStatus = "PAID" | "PARTIAL" | "UNPAID" | "UNRECORDED";

export type PackInvoice = {
  id: string;
  source: "HV" | "PILOT";
  invoiceNumber: string;
  supplierName: string;
  invoiceDate: string;
  currency: string;
  subtotal: number | null;
  tax: number | null;
  total: number;
  paidAmount: number;
  paymentStatus: PackPaymentStatus;
  orderId: string | null;
  orderNumber: string | null;
  grnNumbers: string[];
  status: PackInvoiceStatus;
  matchedWithin48h: boolean | null;
  varianceAmount: number;
  notes: string[];
  categories: PilotCategory[];
};

export type PackException = DerivedException;

/** Included in the clean invoice universe: ISSUED, SUBMITTED, VALIDATED only. */
export const INCLUDED_INVOICE_STATUSES = ["ISSUED", "SUBMITTED", "VALIDATED"] as const;

/** Invoice rows reported separately and never allowed to inflate clean payable/settlement totals. */
export type PackExcludedInvoice = {
  id: string;
  invoiceNumber: string;
  supplierName: string;
  invoiceDate: string;
  status: "DISPUTED" | "CREDIT_NOTE";
  currency: string;
  total: number;
  returnedAmount: number | null;
};

export type PackOpportunity = {
  kind: "PRICE_VARIANCE" | "RECEIPT_GAP";
  title: string;
  detail: string;
  methodology: string;
  amount: number;
  currency: string;
  item: string;
  lines: Array<{ supplierName: string; invoiceNumber: string | null; date: string; quantity: number; unitPrice: number }>;
};

export type ClosePack = {
  tenantId: string;
  propertyId: string;
  propertyName: string;
  from: string;
  to: string;
  category: "ALL" | PilotCategory;
  generatedAt: string;
  invoices: PackInvoice[];
  disputed: PackExcludedInvoice[];
  creditNotes: PackExcludedInvoice[];
  exceptions: PackException[];
  opportunities: PackOpportunity[];
  summary: {
    invoiceCount: number;
    hvInvoiceCount: number;
    externalInvoiceCount: number;
    matchedCount: number;
    matchedRate: number | null;
    matchedWithin48hCount: number;
    matchedWithin48hRate: number | null;
    unmatchedCount: number;
    receiptGapCount: number;
    varianceCount: number;
    totalInvoiced: number;
    totalPaid: number;
    paymentStatus: { paid: number; partial: number; unpaid: number; unrecorded: number };
    opportunityTotal: number;
    disputedCount: number;
    disputedTotal: number;
    creditNoteCount: number;
    creditNoteTotal: number;
  };
};

/** Housekeeping pilot category for a catalogue product (linen/terry, then chemicals). */
export function pilotCategoryForProduct(product: { name?: string | null; subcategory?: string | null; category?: string | null }): PilotCategory {
  const text = `${product.name ?? ""} ${product.subcategory ?? ""} ${product.category ?? ""}`.toLowerCase();
  if (/chemical|clean|detergent|disinfect|sanitis|sanitiz|bleach|chlorine|dishwash|softener|pool|floor|glass cleaner|laundry detergent|laundry liquid|soap/.test(text)) return "CHEMICALS";
  if (/linen|towel|terry|bathrobe|bath robe|bed sheet|sheet|pillow|duvet|bedding|textile|pillowcase|pillow case/.test(text)) return "LINEN";
  return "OTHER";
}

export function normalizeItemKey(description: string, unit: string | null): string {
  const normalized = description.toLowerCase().normalize("NFKC").replace(/[^a-z0-9\u0600-\u06FF]+/g, " ").trim().replace(/\s+/g, " ");
  return `${normalized}|${(unit ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
}

export type HvPackItem = { id: string; description: string; category: PilotCategory; unit: string | null; quantity: number; unitPrice: number };
export type HvPackGrn = { id: string; grnNumber: string; acceptedAt: Date | null; receivedAt: Date | null; createdAt: Date; lines: Array<{ orderItemId: string; acceptedQuantity: number }> };
export type HvPackPayment = { amount: number | null; status: string; paidAt: Date | null };
export type HvPackInvoice = { id: string; invoiceNumber: string; issueDate: Date; createdAt: Date; currency: string; subtotal: number | null; tax: number | null; total: number | null };
export type HvPackOrder = { id: string; orderNumber: string; currency: string; shippingCost: number | null; supplierName: string; createdAt: Date; items: HvPackItem[]; grns: HvPackGrn[] };

export function acceptedByItem(order: Pick<HvPackOrder, "grns">): Map<string, number> {
  const accepted = new Map<string, number>();
  for (const grn of order.grns) {
    for (const line of grn.lines) {
      if (line.acceptedQuantity > 0) accepted.set(line.orderItemId, (accepted.get(line.orderItemId) ?? 0) + line.acceptedQuantity);
    }
  }
  return accepted;
}

export function paymentState(total: number, payments: HvPackPayment[], payablePaidAmount: number | null): { paidAmount: number; status: PackPaymentStatus } {
  const confirmed = payments.filter((payment) => payment.status === "PAID").reduce((sum, payment) => sum + (payment.amount ?? 0), 0);
  const paidAmount = round2(Math.max(confirmed, payablePaidAmount ?? 0));
  if (paidAmount <= 0) return { paidAmount: 0, status: "UNPAID" };
  if (paidAmount + PILOT_AMOUNT_TOLERANCE >= total) return { paidAmount, status: "PAID" };
  return { paidAmount, status: "PARTIAL" };
}

/**
 * Classify one invoice linked to a PO against the PO and its accepted GRN.
 * Returns NO_GRN when no accepted receipt exists, AMOUNT_VARIANCE when the
 * invoice basis differs from accepted receipt value plus delivery, QTY_VARIANCE
 * when accepted quantities fall short of ordered, else MATCHED. Only a MATCHED
 * invoice can be matched within 48 hours; the clock runs from the invoice's
 * recorded time to the later of the invoice and the receipt evidence.
 */
export function classifyHvInvoice(order: HvPackOrder, invoice: HvPackInvoice): {
  status: PackInvoiceStatus;
  matchedWithin48h: boolean | null;
  varianceAmount: number;
  notes: string[];
  grnNumbers: string[];
  exceptions: DerivedException[];
} {
  const exceptions: DerivedException[] = [];
  const notes: string[] = [];
  const grnNumbers = order.grns.map((grn) => grn.grnNumber);
  const accepted = acceptedByItem(order);
  const acceptedTotal = [...accepted.values()].reduce((sum, value) => sum + value, 0);
  const total = invoice.total ?? invoice.subtotal ?? 0;

  if (acceptedTotal <= 0) {
    exceptions.push({
      fingerprint: `NO_GRN:${invoice.id}`, kind: "NO_GRN",
      title: `Invoice ${invoice.invoiceNumber} has no accepted goods receipt`,
      detail: `Invoice from ${order.supplierName} against PO ${order.orderNumber} has no accepted goods receipt; payment should not be released until receipt is recorded.`,
      refType: "INVOICE", refId: invoice.id, amount: round2(total), currency: invoice.currency,
    });
    return { status: "NO_GRN", matchedWithin48h: null, varianceAmount: 0, notes: ["No accepted goods receipt recorded."], grnNumbers, exceptions };
  }

  let qtyVariance = false;
  for (const item of order.items) {
    const itemAccepted = accepted.get(item.id) ?? 0;
    if (itemAccepted < item.quantity) qtyVariance = true;
  }

  const acceptedValue = order.items.reduce((sum, item) => sum + (accepted.get(item.id) ?? 0) * item.unitPrice, 0);
  const match = classifyInvoiceMatch({
    invoiceSubtotal: invoice.subtotal ?? total,
    acceptedGrnValue: round2(acceptedValue),
    receiptLineCount: accepted.size,
    shippingCost: order.shippingCost ?? 0,
    tolerance: PILOT_AMOUNT_TOLERANCE,
  });

  let varianceAmount = 0;
  let amountVariance = false;
  if (!match.matched) {
    amountVariance = true;
    varianceAmount = round2(Math.abs(match.difference ?? 0));
    exceptions.push({
      fingerprint: `AMOUNT_VARIANCE:${invoice.id}`, kind: "AMOUNT_VARIANCE",
      title: `Invoice ${invoice.invoiceNumber} does not match PO ${order.orderNumber} and receipt`,
      detail: match.reason ?? "Invoice amount differs from accepted receipt value.",
      refType: "INVOICE", refId: invoice.id, amount: varianceAmount, currency: invoice.currency,
    });
  }

  const status: PackInvoiceStatus = amountVariance ? "AMOUNT_VARIANCE" : qtyVariance ? "QTY_VARIANCE" : "MATCHED";
  let matchedWithin48h: boolean | null = null;
  if (status === "MATCHED") {
    const evidenceAt = order.grns.reduce<Date>((latest, grn) => {
      const at = grn.acceptedAt ?? grn.receivedAt ?? grn.createdAt;
      return at > latest ? at : latest;
    }, invoice.createdAt);
    matchedWithin48h = (evidenceAt.getTime() - invoice.createdAt.getTime()) / 3_600_000 <= MATCH_WITHIN_HOURS;
    notes.push(`Matched to PO ${order.orderNumber} and ${grnNumbers.length} receipt${grnNumbers.length === 1 ? "" : "s"}.`);
  } else if (status === "QTY_VARIANCE") {
    notes.push("Accepted quantity is below the ordered quantity; see the receipt gap.");
  }
  return { status, matchedWithin48h, varianceAmount, notes, grnNumbers, exceptions };
}

export type OrderGap = { order: HvPackOrder; item: HvPackItem; accepted: number; gap: number; value: number };

/** Receipt gaps on orders that have at least one accepted receipt line (a partial or full delivery occurred). */
export function orderGaps(orders: HvPackOrder[]): OrderGap[] {
  const gaps: OrderGap[] = [];
  for (const order of orders) {
    const accepted = acceptedByItem(order);
    if ([...accepted.values()].reduce((sum, value) => sum + value, 0) <= 0) continue;
    for (const item of order.items) {
      const itemAccepted = accepted.get(item.id) ?? 0;
      const gap = item.quantity - itemAccepted;
      if (gap > 0) gaps.push({ order, item, accepted: itemAccepted, gap, value: round2(gap * item.unitPrice) });
    }
  }
  return gaps;
}

export function receiptGapExceptions(gaps: OrderGap[]): DerivedException[] {
  return gaps.map(({ order, item, accepted, gap, value }) => ({
    fingerprint: `RECEIPT_GAP:${order.id}:${item.id}`, kind: "RECEIPT_GAP",
    title: `Receipt gap on PO ${order.orderNumber}: ${item.description}`,
    detail: `Ordered ${item.quantity}, accepted ${accepted} (${gap} short; ${value.toFixed(2)} ${order.currency} at the locked unit price).`,
    refType: "ORDER_ITEM", refId: item.id, amount: value, currency: order.currency,
  }));
}

export function receiptGapOpportunities(gaps: OrderGap[]): PackOpportunity[] {
  return gaps.map(({ order, item, accepted, gap, value }) => ({
    kind: "RECEIPT_GAP" as const,
    title: `Receipt gap: ${item.description} on PO ${order.orderNumber}`,
    detail: `Ordered ${item.quantity}, accepted ${accepted}; ${gap} ${item.unit ?? "unit"} short at ${item.unitPrice.toFixed(2)} ${order.currency} = ${value.toFixed(2)} ${order.currency}.`,
    methodology: RECEIPT_GAP_METHODOLOGY,
    amount: value, currency: order.currency.toUpperCase(), item: item.description,
    lines: [{ supplierName: order.supplierName, invoiceNumber: null, date: isoDay(order.createdAt), quantity: gap, unitPrice: item.unitPrice }],
  }));
}

export function findPriceVarianceOpportunities(lines: PackLine[], threshold = PILOT_VARIANCE_THRESHOLD): PackOpportunity[] {
  const groups = new Map<string, PackLine[]>();
  for (const line of lines) {
    if (!(line.quantity > 0) || !(line.unitPrice > 0)) continue;
    const key = `${line.currency.toUpperCase()}|${normalizeItemKey(line.description, line.unit)}`;
    const list = groups.get(key) ?? [];
    list.push(line);
    groups.set(key, list);
  }
  const opportunities: PackOpportunity[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const minPrice = Math.min(...group.map((line) => line.unitPrice));
    const maxPrice = Math.max(...group.map((line) => line.unitPrice));
    if (minPrice <= 0 || maxPrice <= minPrice) continue;
    const variancePct = (maxPrice - minPrice) / minPrice;
    if (variancePct < threshold) continue;
    const amount = round2(group.reduce((sum, line) => sum + line.quantity * (line.unitPrice - minPrice), 0));
    if (amount <= 0) continue;
    const currency = group[0].currency.toUpperCase();
    const item = group.reduce((best, line) => (line.description.length < best.description.length ? line : best), group[0]).description;
    const suppliers = new Set(group.map((line) => line.supplierName));
    opportunities.push({
      kind: "PRICE_VARIANCE",
      title: `${item} was billed up to ${(variancePct * 100).toFixed(1)}% above the lowest observed unit price`,
      detail: `Lowest ${minPrice.toFixed(2)} ${currency}, highest ${maxPrice.toFixed(2)} ${currency}; ${amount.toFixed(2)} ${currency} was billed above the lowest observed price across ${suppliers.size} supplier${suppliers.size === 1 ? "" : "s"}.`,
      methodology: PRICE_VARIANCE_METHODOLOGY,
      amount, currency, item,
      lines: [...group].sort((a, b) => a.unitPrice - b.unitPrice || a.supplierName.localeCompare(b.supplierName)).map((line) => ({
        supplierName: line.supplierName, invoiceNumber: line.invoiceNumber, date: line.date, quantity: line.quantity, unitPrice: line.unitPrice,
      })),
    });
  }
  return opportunities.sort((a, b) => b.amount - a.amount);
}

export function summarisePack(
  invoices: PackInvoice[], exceptions: PackException[], opportunities: PackOpportunity[],
  disputed: PackExcludedInvoice[] = [], creditNotes: PackExcludedInvoice[] = [],
): ClosePack["summary"] {
  const hv = invoices.filter((invoice) => invoice.source === "HV");
  const matched = hv.filter((invoice) => invoice.status === "MATCHED");
  const matched48 = hv.filter((invoice) => invoice.matchedWithin48h === true);
  const rate = (numerator: number, denominator: number) => (denominator === 0 ? null : numerator / denominator);
  return {
    invoiceCount: invoices.length,
    hvInvoiceCount: hv.length,
    externalInvoiceCount: invoices.length - hv.length,
    matchedCount: matched.length,
    matchedRate: rate(matched.length, hv.length),
    matchedWithin48hCount: matched48.length,
    matchedWithin48hRate: rate(matched48.length, hv.length),
    unmatchedCount: hv.filter((invoice) => invoice.status !== "MATCHED").length,
    receiptGapCount: exceptions.filter((exception) => exception.kind === "RECEIPT_GAP").length,
    varianceCount: exceptions.filter((exception) => exception.kind === "AMOUNT_VARIANCE").length,
    totalInvoiced: round2(invoices.reduce((sum, invoice) => sum + invoice.total, 0)),
    totalPaid: round2(invoices.reduce((sum, invoice) => sum + invoice.paidAmount, 0)),
    paymentStatus: {
      paid: invoices.filter((invoice) => invoice.paymentStatus === "PAID").length,
      partial: invoices.filter((invoice) => invoice.paymentStatus === "PARTIAL").length,
      unpaid: invoices.filter((invoice) => invoice.paymentStatus === "UNPAID").length,
      unrecorded: invoices.filter((invoice) => invoice.paymentStatus === "UNRECORDED").length,
    },
    opportunityTotal: round2(opportunities.reduce((sum, opportunity) => sum + opportunity.amount, 0)),
    disputedCount: disputed.length,
    disputedTotal: round2(disputed.reduce((sum, invoice) => sum + invoice.total, 0)),
    creditNoteCount: creditNotes.length,
    creditNoteTotal: round2(creditNotes.reduce((sum, invoice) => sum + (invoice.returnedAmount ?? invoice.total), 0)),
  };
}

export function resolvePackPeriod(query: ClosePackQuery, now = new Date()) {
  const to = query.to ?? isoDay(now);
  const toDate = new Date(to + "T00:00:00.000Z");
  const from = query.from ?? isoDay(new Date(toDate.getTime() - 29 * 86_400_000));
  dayRange(from, to);
  return { from, to, category: (query.category ?? "ALL") as "ALL" | PilotCategory };
}

export type RawInvoice = {
  id: string; invoiceNumber: string; issueDate: Date; createdAt: Date; currency: string;
  status?: string; returnedAmount?: unknown;
  subtotal: unknown; vatAmount: unknown; total: unknown;
  payments: Array<{ amount: unknown; status: string; paidAt: Date | null }>;
};
export type RawOrder = {
  id: string; orderNumber: string; currency: string; shippingCost: unknown; createdAt: Date;
  supplier: { name: string };
  items: Array<{ id: string; quantity: number; unitPrice: unknown; product: { name: string; category: string; subcategory: string | null; unitOfMeasure: string; unitPrice: unknown } }>;
  goodsReceiptNotes: Array<{ id: string; grnNumber: string; acceptedAt: Date | null; receivedAt: Date | null; createdAt: Date; lineItems: Array<{ orderItemId: string; acceptedQuantity: number }> }>;
  invoices: RawInvoice[];
};
export type RawPilotInvoice = {
  id: string; supplierName: string; invoiceNumber: string; invoiceDate: Date; category: string; currency: string;
  subtotal: unknown; tax: unknown; total: unknown;
  lines: Array<{ description: string; category: string | null; quantity: unknown; unit: string | null; unitPrice: unknown }>;
};

export type ClosePackData = { orders: RawOrder[]; pilotInvoices: RawPilotInvoice[]; payables: Array<{ invoiceId: string; paidAmount: unknown }> };

/**
 * Assemble the close pack from raw records. Exported for proof tests so the
 * matching, opportunity and summary arithmetic can be tested on fixtures
 * without a database.
 */
export function assembleClosePack(params: {
  property: { id: string; name: string; tenantId: string };
  from: string;
  to: string;
  category: "ALL" | PilotCategory;
  orders: RawOrder[];
  pilotInvoices: RawPilotInvoice[];
  payables: Array<{ invoiceId: string; paidAmount: unknown }>;
  now?: Date;
}): { invoices: PackInvoice[]; disputed: PackExcludedInvoice[]; creditNotes: PackExcludedInvoice[]; exceptions: PackException[]; opportunities: PackOpportunity[]; summary: ClosePack["summary"] } {
  const { property, from, to, category, orders, pilotInvoices, payables, now = new Date() } = params;
  const range = dayRange(from, to);
  const payableByInvoice = new Map(payables.map((payable) => [payable.invoiceId, payable]));
  const invoices: PackInvoice[] = [];
  const disputed: PackExcludedInvoice[] = [];
  const creditNotes: PackExcludedInvoice[] = [];
  const exceptions: PackException[] = [];
  const priceLines: PackLine[] = [];
  const packOrders: HvPackOrder[] = [];

  for (const order of orders) {
    const packOrder: HvPackOrder = {
      id: order.id, orderNumber: order.orderNumber, currency: order.currency,
      shippingCost: order.shippingCost === null || order.shippingCost === undefined ? null : Number(order.shippingCost),
      supplierName: order.supplier.name, createdAt: order.createdAt,
      items: order.items.map((item) => ({
        id: item.id, description: item.product.name,
        category: pilotCategoryForProduct({ name: item.product.name, subcategory: item.product.subcategory, category: item.product.category }),
        unit: item.product.unitOfMeasure ?? null, quantity: item.quantity,
        unitPrice: Number(item.unitPrice ?? item.product.unitPrice ?? 0),
      })),
      grns: order.goodsReceiptNotes.map((grn) => ({
        id: grn.id, grnNumber: grn.grnNumber, acceptedAt: grn.acceptedAt, receivedAt: grn.receivedAt, createdAt: grn.createdAt,
        lines: grn.lineItems.map((line) => ({ orderItemId: line.orderItemId, acceptedQuantity: line.acceptedQuantity })),
      })),
    };
    const orderCategories = [...new Set(packOrder.items.map((item) => item.category))];
    if (category !== "ALL") {
      packOrders.push({ ...packOrder, items: packOrder.items.filter((item) => item.category === category) });
    } else {
      packOrders.push(packOrder);
    }
    for (const invoice of order.invoices) {
      if (invoice.issueDate < range.start || invoice.issueDate >= range.end) continue;
      if (category !== "ALL" && !orderCategories.includes(category)) continue;
      const invoiceStatus = String(invoice.status ?? "ISSUED").toUpperCase();
      // Invoice universe: ISSUED/SUBMITTED/VALIDATED only. DRAFT is excluded entirely;
      // DISPUTED and CREDIT_NOTE are reported separately and never leak into clean totals.
      if (invoiceStatus === "DRAFT") continue;
      if (invoiceStatus === "DISPUTED" || invoiceStatus === "CREDIT_NOTE") {
        const excluded: PackExcludedInvoice = {
          id: invoice.id, invoiceNumber: invoice.invoiceNumber, supplierName: order.supplier.name,
          invoiceDate: isoDay(invoice.issueDate), status: invoiceStatus, currency: invoice.currency,
          total: Number(invoice.total ?? 0),
          returnedAmount: invoice.returnedAmount === null || invoice.returnedAmount === undefined ? null : Number(invoice.returnedAmount),
        };
        if (invoiceStatus === "DISPUTED") disputed.push(excluded);
        else creditNotes.push(excluded);
        continue;
      }
      if (!(INCLUDED_INVOICE_STATUSES as readonly string[]).includes(invoiceStatus)) continue;
      const total = Number(invoice.total ?? 0);
      const payable = payableByInvoice.get(invoice.id);
      const payment = paymentState(
        total,
        invoice.payments.map((entry) => ({ amount: entry.amount === null || entry.amount === undefined ? null : Number(entry.amount), status: entry.status, paidAt: entry.paidAt })),
        payable ? Number(payable.paidAmount) : null,
      );
      const classified = classifyHvInvoice(packOrder, {
        id: invoice.id, invoiceNumber: invoice.invoiceNumber, issueDate: invoice.issueDate, createdAt: invoice.createdAt,
        currency: invoice.currency, subtotal: invoice.subtotal === null || invoice.subtotal === undefined ? null : Number(invoice.subtotal),
        tax: invoice.vatAmount === null || invoice.vatAmount === undefined ? null : Number(invoice.vatAmount),
        total: invoice.total === null || invoice.total === undefined ? null : Number(invoice.total),
      });
      exceptions.push(...classified.exceptions);
      invoices.push({
        id: invoice.id, source: "HV", invoiceNumber: invoice.invoiceNumber, supplierName: order.supplier.name,
        invoiceDate: isoDay(invoice.issueDate), currency: invoice.currency,
        subtotal: invoice.subtotal === null || invoice.subtotal === undefined ? null : Number(invoice.subtotal),
        tax: invoice.vatAmount === null || invoice.vatAmount === undefined ? null : Number(invoice.vatAmount),
        total, paidAmount: payment.paidAmount, paymentStatus: payment.status,
        orderId: order.id, orderNumber: order.orderNumber, grnNumbers: classified.grnNumbers,
        status: classified.status, matchedWithin48h: classified.matchedWithin48h, varianceAmount: classified.varianceAmount,
        notes: classified.notes, categories: orderCategories,
      });
      for (const item of packOrder.items) {
        if (category !== "ALL" && item.category !== category) continue;
        priceLines.push({
          description: item.description, category: item.category, unit: item.unit, quantity: item.quantity, unitPrice: item.unitPrice,
          lineTotal: round2(item.quantity * item.unitPrice), supplierName: order.supplier.name,
          invoiceNumber: invoice.invoiceNumber, date: isoDay(invoice.issueDate), currency: invoice.currency, source: "HV",
        });
      }
    }
  }

  for (const pilot of pilotInvoices) {
    const lineCategories = pilot.lines.map((line) => (line.category as PilotCategory | null) ?? (pilot.category as PilotCategory));
    if (category !== "ALL" && pilot.category !== category && !lineCategories.includes(category)) continue;
    const categories = [...new Set([pilot.category as PilotCategory, ...lineCategories])];
    invoices.push({
      id: pilot.id, source: "PILOT", invoiceNumber: pilot.invoiceNumber, supplierName: pilot.supplierName,
      invoiceDate: isoDay(pilot.invoiceDate), currency: pilot.currency,
      subtotal: pilot.subtotal === null || pilot.subtotal === undefined ? null : Number(pilot.subtotal),
      tax: pilot.tax === null || pilot.tax === undefined ? null : Number(pilot.tax),
      total: Number(pilot.total), paidAmount: 0, paymentStatus: "UNRECORDED",
      orderId: null, orderNumber: null, grnNumbers: [], status: "NO_PO", matchedWithin48h: null, varianceAmount: 0,
      notes: ["External supplier invoice (price baseline); no purchase order in the record."], categories,
    });
    for (const line of pilot.lines) {
      const lineCategory = (line.category as PilotCategory | null) ?? (pilot.category as PilotCategory);
      if (category !== "ALL" && lineCategory !== category) continue;
      const quantity = Number(line.quantity);
      const unitPrice = Number(line.unitPrice);
      priceLines.push({
        description: line.description, category: lineCategory, unit: line.unit, quantity, unitPrice,
        lineTotal: round2(quantity * unitPrice), supplierName: pilot.supplierName, invoiceNumber: pilot.invoiceNumber,
        date: isoDay(pilot.invoiceDate), currency: pilot.currency, source: "PILOT",
      });
    }
  }

  const gaps = orderGaps(packOrders);
  exceptions.push(...receiptGapExceptions(gaps));
  const opportunities = [...findPriceVarianceOpportunities(priceLines), ...receiptGapOpportunities(gaps)].sort((a, b) => b.amount - a.amount);
  const sortedInvoices = [...invoices].sort((a, b) => (a.invoiceDate < b.invoiceDate ? -1 : a.invoiceDate > b.invoiceDate ? 1 : a.invoiceNumber.localeCompare(b.invoiceNumber)));
  const byDate = (a: PackExcludedInvoice, b: PackExcludedInvoice) => (a.invoiceDate < b.invoiceDate ? -1 : a.invoiceDate > b.invoiceDate ? 1 : a.invoiceNumber.localeCompare(b.invoiceNumber));
  disputed.sort(byDate);
  creditNotes.sort(byDate);
  return {
    invoices: sortedInvoices, disputed, creditNotes, exceptions, opportunities,
    summary: summarisePack(sortedInvoices, exceptions, opportunities, disputed, creditNotes),
  };
}

/** Build the close pack for a property the actor may reach. */
export async function buildClosePack(actor: PilotActor, propertyId: string, query: ClosePackQuery = {}, now = new Date()): Promise<ClosePack> {
  const property = await pilotPropertyForActor(actor, propertyId);
  const { from, to, category } = resolvePackPeriod(query, now);
  const range = dayRange(from, to);

  const orders = await prisma.order.findMany({
    where: {
      tenantId: property.tenantId, hotelId: property.hotelId, propertyId: property.id, deletedAt: null,
      status: { notIn: ["DRAFT", "CANCELLED"] },
      OR: [
        { createdAt: { gte: range.start, lt: range.end } },
        { invoices: { some: { deletedAt: null, issueDate: { gte: range.start, lt: range.end } } } },
      ],
    },
    include: {
      supplier: { select: { name: true } },
      items: { where: { deletedAt: null }, include: { product: { select: { name: true, sku: true, category: true, subcategory: true, unitOfMeasure: true, unitPrice: true } } } },
      invoices: { where: { deletedAt: null }, include: { payments: { where: { deletedAt: null } } }, orderBy: { createdAt: "asc" } },
      goodsReceiptNotes: { where: { deletedAt: null }, include: { lineItems: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const invoiceIds = orders.flatMap((order) => order.invoices.map((invoice) => invoice.id));
  const payables = invoiceIds.length > 0
    ? await prisma.payable.findMany({ where: { tenantId: property.tenantId, hotelId: property.hotelId, invoiceId: { in: invoiceIds }, deletedAt: null }, select: { invoiceId: true, paidAmount: true } })
    : [];
  const pilotInvoices = await prisma.pilotInvoice.findMany({
    where: { tenantId: property.tenantId, propertyId: property.id, deletedAt: null, invoiceDate: { gte: range.start, lt: range.end } },
    include: { lines: true },
    orderBy: [{ invoiceDate: "asc" }, { createdAt: "asc" }],
  });

  const assembled = assembleClosePack({
    property: { id: property.id, name: property.name, tenantId: property.tenantId },
    from, to, category,
    orders: orders as unknown as RawOrder[],
    pilotInvoices: pilotInvoices as unknown as RawPilotInvoice[],
    payables: payables as unknown as Array<{ invoiceId: string; paidAmount: unknown }>,
    now,
  });

  return {
    tenantId: property.tenantId, propertyId: property.id, propertyName: property.name,
    from, to, category, generatedAt: now.toISOString(),
    ...assembled,
  };
}

/** Build the close pack and sync the derived exceptions for the property queue (explicit write path). */
export async function refreshPilotClosePack(actor: PilotActor, propertyId: string, query: ClosePackQuery = {}, now = new Date()) {
  const pack = await buildClosePack(actor, propertyId, query, now);
  const { exceptions, created } = await syncPilotExceptions({ id: pack.propertyId, tenantId: pack.tenantId }, pack.exceptions);
  return { pack, exceptions, created };
}
