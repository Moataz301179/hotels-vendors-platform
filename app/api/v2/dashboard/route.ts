import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActor } from "@/lib/v2-auth";
import { buildProcurementSignals, type SpendRow } from "@/lib/intelligence/procurement-signals";
import { computeCreditUsedFromLedger, type TxnSum } from "@/lib/finance/credit-ledger";
import { buildReorderSurface, type ReorderSurfaceResult } from "@/lib/ai/reorder-surface";

const DAY_MS = 86_400_000;

type UrgentItem = { title: string; detail: string; href: string };
type HotelOps = {
  stages: { awaitingApproval: number; inMotion: number; delivered30: number; exceptions: number };
  spend: { current: number; series: { label: string; amount: number }[] };
  eta: { issues: number; inFlight: number };
  credit: { limit: number; used: number } | null;
  signals: { count: number; top?: { kind: string; headline: string; detail: string; confidence: string; basis: string } };
  urgent: UrgentItem[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Hotel-scope operational picture. Computed only for the HOTEL platform role, only tenant-scoped. */
async function hotelOperations(user: { tenantId: string; hotelId: string | null }): Promise<HotelOps> {
  const now = new Date();
  const ago30 = new Date(now.getTime() - 30 * DAY_MS);
  const hotelScope = user.hotelId
    ? { tenantId: user.tenantId, hotelId: user.hotelId }
    : { tenantId: user.tenantId };
  const [
    awaitingApproval, inMotion, delivered30, disputed,
    etaNeedingAttention, etaInSubmission,
    pendingApprovals, rejectedInvoices, disputedOrders,
    spendNow, spendSeries, spendByCategory, credit,
  ] = await Promise.all([
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "PENDING_APPROVAL" } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: { in: ["APPROVED", "SUPPLIER_ACCEPTED", "CONFIRMED", "IN_TRANSIT", "PARTIALLY_DELIVERED"] } } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "DELIVERED", updatedAt: { gte: ago30 } } }),
    prisma.order.count({ where: { ...hotelScope, deletedAt: null, status: "DISPUTED" } }),
    prisma.invoice.count({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["REJECTED", "MANUAL_RESOLUTION"] } } }),
    prisma.invoice.count({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["PENDING", "SUBMITTING", "RETRYING"] } } }),
    prisma.order.findMany({ where: { ...hotelScope, deletedAt: null, status: "PENDING_APPROVAL" }, orderBy: { createdAt: "asc" }, take: 2, select: { orderNumber: true, createdAt: true } }),
    prisma.invoice.findMany({ where: { ...hotelScope, deletedAt: null, etaStatus: { in: ["REJECTED", "MANUAL_RESOLUTION"] } }, orderBy: { issueDate: "asc" }, take: 2, select: { invoiceNumber: true } }),
    prisma.order.findMany({ where: { ...hotelScope, deletedAt: null, status: "DISPUTED" }, orderBy: { updatedAt: "asc" }, take: 2, select: { orderNumber: true } }),
    prisma.spendRecord.aggregate({ where: { ...hotelScope, deletedAt: null, year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 }, _sum: { amount: true } }),
    prisma.spendRecord.groupBy({ by: ["year", "month"], where: { ...hotelScope, deletedAt: null }, _sum: { amount: true }, orderBy: [{ year: "asc" }, { month: "asc" }] }),
    prisma.spendRecord.groupBy({ by: ["year", "month", "category"], where: { ...hotelScope, deletedAt: null }, _sum: { amount: true, orderCount: true }, orderBy: [{ year: "asc" }, { month: "asc" }, { category: "asc" }] }),
    user.hotelId
      ? prisma.hotel.findUnique({ where: { id: user.hotelId }, select: { creditLimit: true, creditUsed: true } })
      : Promise.resolve(null),
  ]);

  const urgent: UrgentItem[] = [];
  for (const order of pendingApprovals) {
    const days = Math.max(1, Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / DAY_MS));
    urgent.push({ title: `Approval waiting — ${order.orderNumber}`, detail: `${days} day${days === 1 ? "" : "s"} at the authority gate.`, href: "/orders?view=approval" });
  }
  for (const invoice of rejectedInvoices) {
    urgent.push({ title: `ETA failure — ${invoice.invoiceNumber}`, detail: "Tax authority rejected this invoice; resolve before settlement or funding.", href: "/eta-compliance" });
  }
  for (const order of disputedOrders) {
    urgent.push({ title: `Delivery dispute — ${order.orderNumber}`, detail: "Disputed receipt needs resolution evidence before settlement.", href: "/orders" });
  }

  const spendRows: SpendRow[] = (spendByCategory as { year: number; month: number; category: string; _sum: { amount: unknown; orderCount: unknown } }[]).map((row) => ({
    year: row.year,
    month: row.month,
    category: row.category,
    amount: Number(row._sum.amount ?? 0),
    records: Number(row._sum.orderCount ?? 0),
  }));
  const signalResult = buildProcurementSignals(spendRows, now);
  const topSignal = signalResult.signals[0];

  // creditUsed is otherwise unwritten state: when the stored field is empty,
  // derive the drawdown from the appended CreditTransaction ledger.
  let creditValue: { limit: number; used: number } | null = null;
  if (credit && credit.creditLimit != null) {
    const storedUsed = credit.creditUsed == null ? null : Number(credit.creditUsed);
    let used = storedUsed ?? 0;
    if (storedUsed == null) {
      const ledgerSums = await prisma.creditTransaction.groupBy({
        by: ["type"],
        where: { ...hotelScope, deletedAt: null },
        _sum: { amount: true },
      });
      used = computeCreditUsedFromLedger(ledgerSums as unknown as readonly TxnSum[]);
    }
    creditValue = { limit: Number(credit.creditLimit), used };
  }

  return {
    stages: { awaitingApproval, inMotion, delivered30, exceptions: disputed },
    spend: {
      current: Number(spendNow._sum.amount ?? 0),
      series: (spendSeries.slice(-6) as { year: number; month: number; _sum: { amount: unknown } }[]).map((point) => ({
        label: `${MONTHS[point.month - 1]} ${point.year}`,
        amount: Number(point._sum.amount ?? 0),
      })),
    },
    eta: { issues: etaNeedingAttention, inFlight: etaInSubmission },
    credit: creditValue,
    signals: {
      count: signalResult.signals.length,
      ...(topSignal
        ? { top: { kind: topSignal.kind, headline: topSignal.headline, detail: topSignal.detail, confidence: topSignal.confidence, basis: topSignal.basis } }
        : {}),
    },
    urgent: urgent.slice(0, 5),
  };
}

/**
 * Buyers count their own RFQs. A supplier's RFQs are the ones granted to it
 * through RfqSupplierAccess (RfqRequest.supplierId stays null for sealed RFQs),
 * so counting by RfqRequest.supplierId always returned 0 for suppliers.
 */
async function countOpenRfqs(user: { platformRole: string; supplierId: string | null; tenantId: string }, supplierScope: { supplierId: string } | { tenantId: string }) {
  const status = { in: ["PENDING", "QUOTED"] as ("PENDING" | "QUOTED")[] };
  if (user.platformRole !== "SUPPLIER") return prisma.rfqRequest.count({ where: { ...supplierScope, deletedAt: null, status } });
  if (!user.supplierId) return 0;
  const grants = await prisma.rfqSupplierAccess.findMany({
    where: { supplierId: user.supplierId, supplierTenantId: user.tenantId, revokedAt: null },
    select: { rfqId: true },
  });
  if (!grants.length) return 0;
  return prisma.rfqRequest.count({ where: { id: { in: grants.map((g) => g.rfqId) }, deletedAt: null, status } });
}

export async function GET() {
  const user = await getActor(); if (!user) return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const supplierScope = user.platformRole === 'SUPPLIER' ? { supplierId: user.supplierId || '__unassigned__' } : { tenantId: user.tenantId };
  const [orders, rfqs, opportunities, savings, products, suppliers, shipments, fundingRequests, potential] = await Promise.all([
    prisma.order.count({ where: { ...supplierScope, deletedAt: null } }), countOpenRfqs(user, supplierScope),
    prisma.opportunity.count({ where: { tenantId: user.tenantId, deletedAt: null, status: { notIn: ["CLOSED", "VERIFIED"] } } }), prisma.savingsLedger.aggregate({ where: { tenantId: user.tenantId, deletedAt: null }, _sum: { realizedAmount: true, verifiedAmount: true, potentialSaving: true } }),
    prisma.product.count({ where: { ...supplierScope, deletedAt: null, status: "ACTIVE" } }), prisma.supplier.count({ where: { tenantId: user.tenantId, deletedAt: null, status: "ACTIVE" } }), prisma.shipment.count({ where: { tenantId: user.tenantId, deletedAt: null } }), prisma.factoringRequest.count({ where: { tenantId: user.tenantId, deletedAt: null } }), prisma.opportunity.aggregate({ where: { tenantId: user.tenantId, deletedAt: null, status: { notIn: ["CLOSED", "VERIFIED"] } }, _sum: { potentialImpact: true } })
  ]);
  const hotel = user.platformRole === 'HOTEL' ? await hotelOperations(user) : undefined;
  // Forecast-driven reorder surface. Built only for the HOTEL role so the
  // buyer sees the same recommendation the algorithm computes, without
  // exposing `generateBatchForecast` directly. Failures are soft: an
  // unavailable forecast never blocks the dashboard.
  let reorder: ReorderSurfaceResult | null = null;
  if (user.platformRole === 'HOTEL') {
    try { reorder = await buildReorderSurface({ tenantId: user.tenantId }); }
    catch (error) { console.error("[dashboard] reorder surface failed:", error); }
  }
  return NextResponse.json({
    role: user.platformRole, organizationRole: user.role,
    metrics: {
      orders, rfqs, shipments, fundingRequests, opportunities, activeProducts: products, activeSuppliers: suppliers,
      realizedSavings: savings._sum.realizedAmount ?? 0, verifiedSavings: savings._sum.verifiedAmount ?? 0, potentialSavings: potential._sum.potentialImpact ?? 0
    },
    ...(hotel ? { hotel } : {}),
    ...(reorder ? { reorder } : {}),
  });
}
