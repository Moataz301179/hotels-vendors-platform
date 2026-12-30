/**
 * Consolidated procurement & financial reporting (tenant-scoped).
 *
 * Keeps distinct financial states separate — never sums unlike states into a
 * misleading total:
 *  - open commitments: orders in PENDING_APPROVAL/APPROVED/CONFIRMED/IN_TRANSIT/PARTIALLY_DELIVERED
 *  - invoiced: recorded invoices in an issued state (ISSUED/SUBMITTED/VALIDATED/DISPUTED/CREDIT_NOTE)
 *  - confirmed paid: Payment rows with status PAID AND a recorded paidAt (never pending/unconfirmed)
 *  - posted receipts: posted JournalEntry totalDebit for sourceType GOODS_RECEIPT_NOTE
 * All monetary buckets are grouped per currency where a currency exists.
 *
 * Unavailable dimensions are reported explicitly rather than inferred:
 *  - DepartmentBudget has no hotelId → budgets are tenant/department-level only.
 *  - JournalLine has no cost-centre dimension (costCentre exists only on Order).
 *  - JournalEntry carries no currency column → posted-receipts debit is reported
 *    as a raw posted amount with that limitation stated.
 */
import { prisma } from "@/lib/prisma";
import { PROPERTY_GROUP_ROLES as GROUP_ROLES } from "@/lib/tenant/property-scope";

export const REPORT_OPEN_COMMITMENT_STATUSES = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
  "IN_TRANSIT",
  "PARTIALLY_DELIVERED",
] as const;

const ISSUED_INVOICE_STATUSES = new Set(["ISSUED", "SUBMITTED", "VALIDATED", "DISPUTED", "CREDIT_NOTE"]);
const HOTEL_FINANCE_ROLES = new Set(["OWNER", "REGIONAL_GM", "GM", "FINANCIAL_CONTROLLER"]);

export type ConsolidatedScopeDecision =
  | { ok: true; mode: "TENANT" | "PROPERTY"; hotelId: string | null }
  | { ok: false; status: 401 | 403; error: string };

export function resolveConsolidatedScope(actor: {
  platformRole: string;
  role: string;
  hotelId: string | null;
} | null): ConsolidatedScopeDecision {
  if (!actor) return { ok: false, status: 401, error: "UNAUTHENTICATED" };
  if (actor.platformRole === "ADMIN") return { ok: true, mode: "TENANT", hotelId: null };
  if (actor.platformRole !== "HOTEL") return { ok: false, status: 403, error: "CONSOLIDATED_REPORT_ROLE_REQUIRED" };
  if (actor.hotelId) {
    if (!HOTEL_FINANCE_ROLES.has(actor.role)) return { ok: false, status: 403, error: "CONSOLIDATED_REPORT_ROLE_REQUIRED" };
    return { ok: true, mode: "PROPERTY", hotelId: actor.hotelId };
  }
  if (!GROUP_ROLES.has(actor.role)) return { ok: false, status: 403, error: "GROUP_REPORT_ROLE_REQUIRED" };
  return { ok: true, mode: "TENANT", hotelId: null };
}

type Amounts = Record<string, number>;
const addAmount = (bucket: Amounts, currency: string, amount: number) => {
  const key = (currency || "UNKNOWN").toUpperCase();
  bucket[key] = Math.round(((bucket[key] ?? 0) + amount) * 100) / 100;
};
const num = (value: unknown): number => {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export interface ConsolidatedPropertyReport {
  hotelId: string;
  hotelName: string;
  orders: { total: number; openCommitments: Amounts; deliveredOrders: number };
  invoices: { issued: Amounts; byStatus: Record<string, number>; unpaidOrOverdue: number };
  payments: { confirmedPaid: Amounts; unconfirmedPaidRecords: number };
  receipts: { discrepancyGrns: number; rejectedQuantity: number; postedReceiptsDebit: number };
  suppliers: { distinctCount: number; topByOrders: Array<{ supplierId: string; orders: number; deliveredOrders: number }> };
}

export interface ConsolidatedReportResult {
  generatedAt: string;
  tenantId: string;
  scope: { mode: "TENANT" | "PROPERTY"; hotelId: string | null };
  properties: ConsolidatedPropertyReport[];
  consolidated: {
    propertyCount: number;
    ordersTotal: number;
    deliveredOrders: number;
    openCommitments: Amounts;
    issuedInvoices: Amounts;
    confirmedPaid: Amounts;
    discrepancyGrns: number;
    rejectedQuantity: number;
    postedReceiptsDebit: number;
  };
  unavailableDimensions: string[];
  supplierPerformanceReference: string;
}

export async function buildConsolidatedReport(params: {
  tenantId: string;
  hotelId?: string | null;
  now?: Date;
}): Promise<ConsolidatedReportResult> {
  const now = params.now ?? new Date();
  const hotelId = params.hotelId ?? null;
  const scopeWhere = { tenantId: params.tenantId, ...(hotelId ? { hotelId } : {}), deletedAt: null };

  const hotels = await prisma.hotel.findMany({
    where: { tenantId: params.tenantId, deletedAt: null, ...(hotelId ? { id: hotelId } : {}) },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const [orders, invoices, payments, grns, journalEntries] = await Promise.all([
    prisma.order.findMany({
      where: scopeWhere,
      select: { id: true, hotelId: true, supplierId: true, status: true, subtotal: true, total: true, currency: true },
    }),
    prisma.invoice.findMany({
      where: scopeWhere,
      select: { hotelId: true, status: true, paymentStatus: true, total: true, currency: true },
    }),
    prisma.payment.findMany({
      where: scopeWhere,
      select: { hotelId: true, status: true, amount: true, currency: true, paidAt: true },
    }),
    prisma.goodsReceiptNote.findMany({
      where: scopeWhere,
      select: { hotelId: true, status: true, lineItems: { select: { rejectedQuantity: true } } },
    }),
    prisma.journalEntry.findMany({
      where: { tenantId: params.tenantId, deletedAt: null, status: "POSTED", sourceType: "GOODS_RECEIPT_NOTE", ...(hotelId ? { hotelId } : {}) },
      select: { hotelId: true, totalDebit: true },
    }),
  ]);

  const propertyMap = new Map<string, ConsolidatedPropertyReport>();
  for (const hotel of hotels) {
    propertyMap.set(hotel.id, {
      hotelId: hotel.id,
      hotelName: hotel.name,
      orders: { total: 0, openCommitments: {}, deliveredOrders: 0 },
      invoices: { issued: {}, byStatus: {}, unpaidOrOverdue: 0 },
      payments: { confirmedPaid: {}, unconfirmedPaidRecords: 0 },
      receipts: { discrepancyGrns: 0, rejectedQuantity: 0, postedReceiptsDebit: 0 },
      suppliers: { distinctCount: 0, topByOrders: [] },
    });
  }
  const ensure = (id: string): ConsolidatedPropertyReport | null => propertyMap.get(id) ?? null;
  const supplierStats = new Map<string, Map<string, { orders: number; deliveredOrders: number }>>();

  let ordersTotal = 0;
  let deliveredOrders = 0;
  for (const order of orders) {
    const report = ensure(order.hotelId);
    if (!report) continue;
    ordersTotal += 1;
    report.orders.total += 1;
    const amount = order.subtotal != null ? num(order.subtotal) : num(order.total);
    if ((REPORT_OPEN_COMMITMENT_STATUSES as readonly string[]).includes(order.status)) {
      addAmount(report.orders.openCommitments, order.currency, amount);
    }
    if (order.status === "DELIVERED") {
      report.orders.deliveredOrders += 1;
      deliveredOrders += 1;
    }
    const suppliers = supplierStats.get(order.hotelId) ?? new Map<string, { orders: number; deliveredOrders: number }>();
    const stat = suppliers.get(order.supplierId) ?? { orders: 0, deliveredOrders: 0 };
    stat.orders += 1;
    if (order.status === "DELIVERED") stat.deliveredOrders += 1;
    suppliers.set(order.supplierId, stat);
    supplierStats.set(order.hotelId, suppliers);
  }

  for (const invoice of invoices) {
    const report = ensure(invoice.hotelId);
    if (!report) continue;
    if (ISSUED_INVOICE_STATUSES.has(invoice.status)) {
      addAmount(report.invoices.issued, invoice.currency, num(invoice.total));
    }
    report.invoices.byStatus[invoice.status] = (report.invoices.byStatus[invoice.status] ?? 0) + 1;
    if (["UNPAID", "OVERDUE", "PARTIALLY_PAID"].includes(invoice.paymentStatus)) report.invoices.unpaidOrOverdue += 1;
  }

  for (const payment of payments) {
    const report = ensure(payment.hotelId);
    if (!report) continue;
    if (payment.status === "PAID" && payment.paidAt) {
      addAmount(report.payments.confirmedPaid, payment.currency, num(payment.amount));
    } else if (payment.status === "PAID") {
      // Status says paid but no confirmation timestamp: never count as confirmed.
      report.payments.unconfirmedPaidRecords += 1;
    }
  }

  for (const grn of grns) {
    const report = ensure(grn.hotelId);
    if (!report) continue;
    if (["PARTIALLY_ACCEPTED", "REJECTED"].includes(grn.status) || grn.lineItems.some((line) => num(line.rejectedQuantity) > 0)) {
      report.receipts.discrepancyGrns += 1;
    }
    report.receipts.rejectedQuantity += grn.lineItems.reduce((sum, line) => sum + num(line.rejectedQuantity), 0);
  }

  for (const entry of journalEntries) {
    if (!entry.hotelId) continue;
    const report = ensure(entry.hotelId);
    if (!report) continue;
    report.receipts.postedReceiptsDebit = Math.round((report.receipts.postedReceiptsDebit + num(entry.totalDebit)) * 100) / 100;
  }

  for (const [hotelIdKey, suppliers] of supplierStats) {
    const report = ensure(hotelIdKey);
    if (!report) continue;
    const ranked = [...suppliers.entries()]
      .map(([supplierId, stat]) => ({ supplierId, ...stat }))
      .sort((a, b) => b.orders - a.orders || b.deliveredOrders - a.deliveredOrders)
      .slice(0, 5);
    report.suppliers = { distinctCount: suppliers.size, topByOrders: ranked };
  }

  const consolidated = {
    propertyCount: propertyMap.size,
    ordersTotal,
    deliveredOrders,
    openCommitments: {} as Amounts,
    issuedInvoices: {} as Amounts,
    confirmedPaid: {} as Amounts,
    discrepancyGrns: 0,
    rejectedQuantity: 0,
    postedReceiptsDebit: 0,
  };
  for (const report of propertyMap.values()) {
    for (const [currency, amount] of Object.entries(report.orders.openCommitments)) addAmount(consolidated.openCommitments, currency, amount);
    for (const [currency, amount] of Object.entries(report.invoices.issued)) addAmount(consolidated.issuedInvoices, currency, amount);
    for (const [currency, amount] of Object.entries(report.payments.confirmedPaid)) addAmount(consolidated.confirmedPaid, currency, amount);
    consolidated.discrepancyGrns += report.receipts.discrepancyGrns;
    consolidated.rejectedQuantity += report.receipts.rejectedQuantity;
    consolidated.postedReceiptsDebit = Math.round((consolidated.postedReceiptsDebit + report.receipts.postedReceiptsDebit) * 100) / 100;
  }

  const unavailableDimensions: string[] = [];
  if (hotelId) {
    unavailableDimensions.push("Single-property scope: group consolidated totals across other properties are not included.");
  }
  unavailableDimensions.push("Department budgets are tenant/department-level (DepartmentBudget has no hotelId) and cannot be attributed per property here.");
  unavailableDimensions.push("JournalLine has no cost-centre dimension; costCentre exists only on Order, so cost-centre financial attribution is unavailable.");
  unavailableDimensions.push("postedReceiptsDebit is the sum of posted GOODS_RECEIPT_NOTE JournalEntry.totalDebit; JournalEntry has no currency column, so this figure is not split by currency.");
  if ([...propertyMap.values()].some((report) => report.payments.unconfirmedPaidRecords > 0)) {
    unavailableDimensions.push("Some payments have status PAID without a recorded paidAt timestamp; they are counted as unconfirmed and excluded from confirmedPaid.");
  }

  return {
    generatedAt: now.toISOString(),
    tenantId: params.tenantId,
    scope: { mode: hotelId ? "PROPERTY" : "TENANT", hotelId },
    properties: [...propertyMap.values()].sort((a, b) => a.hotelName.localeCompare(b.hotelName)),
    consolidated,
    unavailableDimensions,
    supplierPerformanceReference: "/api/v2/intelligence/solver/suppliers (private scorecards computed from delivered orders, disputes and ETA outcomes)",
  };
}
