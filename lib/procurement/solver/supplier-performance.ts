/**
 * Solver — supplier performance briefs.
 *
 * Wires the existing private `buildSupplierScorecard` logic to real,
 * tenant-scoped operational records:
 *  - delivered orders (Order.status = DELIVERED)
 *  - on-time evidence: GRN acceptedAt/receivedAt (or order.updatedAt when no
 *    GRN timestamp is recorded) compared with the order's estimatedDelivery
 *  - disputes attached to the tenant's orders
 *  - issued invoices and ETA-rejected invoices
 *
 * Supplier visibility comes only through the tenant's own orders (Supplier
 * rows belong to the supplier tenant, so they are fetched by id from the
 * tenant-scoped order set). No fabricated scores: suppliers without delivered
 * orders are labelled INSUFFICIENT/PROVISIONAL and must not be ranked as if
 * proven.
 */
import { prisma } from "@/lib/prisma";
import { buildSupplierScorecard, type Scorecard, type ScorecardInputs } from "@/lib/intelligence/supplier-scorecard";

export type PerformanceDataStatus = "SUFFICIENT" | "PROVISIONAL" | "INSUFFICIENT";

export interface SupplierPerformanceBrief {
  supplierId: string;
  supplierName: string;
  scorecard: Scorecard;
  inputs: ScorecardInputs;
  dataStatus: PerformanceDataStatus;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  evidence: string[];
  brief: string;
  suggestedNext: string;
}

export interface SupplierPerformanceResult {
  generatedAt: string;
  hotelId: string | null;
  scope: "HOTEL" | "TENANT";
  suppliers: SupplierPerformanceBrief[];
  unavailableReasons: string[];
}

const ISSUED_INVOICE_STATUSES = new Set(["ISSUED", "SUBMITTED", "VALIDATED", "DISPUTED", "CREDIT_NOTE"]);

export function classifyPerformanceData(inputs: Pick<ScorecardInputs, "deliveredOrders" | "invoicesIssued">): {
  dataStatus: PerformanceDataStatus;
  confidence: "HIGH" | "MEDIUM" | "LOW";
} {
  if (inputs.deliveredOrders >= 3) return { dataStatus: "SUFFICIENT", confidence: "HIGH" };
  if (inputs.deliveredOrders > 0 || inputs.invoicesIssued > 0) return { dataStatus: "PROVISIONAL", confidence: "MEDIUM" };
  return { dataStatus: "INSUFFICIENT", confidence: "LOW" };
}

export async function buildSupplierPerformanceBriefs(params: {
  tenantId: string;
  hotelId?: string | null;
  limit?: number;
  now?: Date;
}): Promise<SupplierPerformanceResult> {
  const now = params.now ?? new Date();
  const hotelId = params.hotelId ?? null;
  const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);
  const orderScope = { tenantId: params.tenantId, deletedAt: null, ...(hotelId ? { hotelId } : {}) };

  const orders = await prisma.order.findMany({
    where: orderScope,
    select: { id: true, supplierId: true, status: true, estimatedDelivery: true, updatedAt: true },
    orderBy: { createdAt: "desc" },
  });

  const unavailableReasons: string[] = [];
  if (!orders.length) {
    return {
      generatedAt: now.toISOString(), hotelId, scope: hotelId ? "HOTEL" : "TENANT",
      suppliers: [], unavailableReasons: ["No orders exist in this scope yet; supplier performance is not determined."],
    };
  }

  const orderIds = orders.map((order) => order.id);
  const deliveryOrderIds = orders.filter((order) => order.status === "DELIVERED").map((order) => order.id);
  const supplierIds = [...new Set(orders.map((order) => order.supplierId))];

  const [suppliers, grns, disputes, invoices] = await Promise.all([
    prisma.supplier.findMany({ where: { id: { in: supplierIds } }, select: { id: true, name: true } }),
    deliveryOrderIds.length
      ? prisma.goodsReceiptNote.findMany({
          where: { tenantId: params.tenantId, orderId: { in: deliveryOrderIds }, deletedAt: null, status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } },
          select: { orderId: true, acceptedAt: true, receivedAt: true },
          orderBy: { receivedAt: "asc" },
        })
      : Promise.resolve([] as Array<{ orderId: string; acceptedAt: Date | null; receivedAt: Date }>),
    prisma.dispute.findMany({
      where: { tenantId: params.tenantId, deletedAt: null, orderId: { in: orderIds } },
      select: { orderId: true },
    }),
    prisma.invoice.findMany({
      where: { tenantId: params.tenantId, ...(hotelId ? { hotelId } : {}), deletedAt: null },
      select: { supplierId: true, status: true, etaStatus: true },
    }),
  ]);

  const supplierNames = new Map(suppliers.map((supplier) => [supplier.id, supplier.name]));
  const orderSupplier = new Map(orders.map((order) => [order.id, order.supplierId]));
  const deliveredBySupplier = new Map<string, typeof orders>();
  for (const order of orders) {
    if (order.status !== "DELIVERED") continue;
    const list = deliveredBySupplier.get(order.supplierId) ?? [];
    list.push(order);
    deliveredBySupplier.set(order.supplierId, list);
  }
  const grnByOrder = new Map<string, { acceptedAt: Date | null; receivedAt: Date }>();
  for (const grn of grns) {
    if (!grnByOrder.has(grn.orderId)) grnByOrder.set(grn.orderId, { acceptedAt: grn.acceptedAt, receivedAt: grn.receivedAt });
  }
  const disputedSupplierOrders = new Map<string, Set<string>>();
  for (const dispute of disputes) {
    const supplierId = orderSupplier.get(dispute.orderId);
    if (!supplierId) continue;
    const set = disputedSupplierOrders.get(supplierId) ?? new Set<string>();
    set.add(dispute.orderId);
    disputedSupplierOrders.set(supplierId, set);
  }
  const invoiceStats = new Map<string, { issued: number; etaRejected: number }>();
  for (const invoice of invoices) {
    if (!ISSUED_INVOICE_STATUSES.has(invoice.status)) continue;
    const stat = invoiceStats.get(invoice.supplierId) ?? { issued: 0, etaRejected: 0 };
    stat.issued += 1;
    if (invoice.etaStatus === "REJECTED") stat.etaRejected += 1;
    invoiceStats.set(invoice.supplierId, stat);
  }

  let estimatedDeliveryCount = 0;
  const briefs: SupplierPerformanceBrief[] = [];
  for (const supplierId of supplierIds) {
    const delivered = deliveredBySupplier.get(supplierId) ?? [];
    let onTimeOrders = 0;
    let withCommitment = 0;
    for (const order of delivered) {
      if (!order.estimatedDelivery) continue;
      withCommitment += 1;
      estimatedDeliveryCount += 1;
      const grn = grnByOrder.get(order.id);
      const completedAt = grn?.acceptedAt ?? grn?.receivedAt ?? order.updatedAt;
      if (completedAt.getTime() <= order.estimatedDelivery.getTime()) onTimeOrders += 1;
    }
    const stat = invoiceStats.get(supplierId) ?? { issued: 0, etaRejected: 0 };
    const disputedOrders = disputedSupplierOrders.get(supplierId)?.size ?? 0;
    const inputs: ScorecardInputs = {
      deliveredOrders: delivered.length,
      onTimeOrders,
      disputedOrders,
      invoicesIssued: stat.issued,
      etaRejectedInvoices: stat.etaRejected,
    };
    const scorecard = buildSupplierScorecard(inputs);
    const { dataStatus, confidence } = classifyPerformanceData(inputs);
    const evidence: string[] = [
      `${delivered.length} delivered order(s) in ${hotelId ? "this property" : "this tenant"}.`,
      `${onTimeOrders} of ${withCommitment} delivered order(s) with a delivery commitment were completed on time (GRN accepted/received time or order update vs estimatedDelivery).`,
      `${disputedOrders} order(s) reached dispute; ${stat.issued} invoice(s) issued, ${stat.etaRejected} rejected by ETA.`,
      scorecard.basis,
    ];
    if (withCommitment < delivered.length) {
      evidence.push(`${delivered.length - withCommitment} delivered order(s) had no estimatedDelivery and are excluded from the on-time numerator.`);
    }
    const brief = dataStatus === "SUFFICIENT"
      ? `${supplierNames.get(supplierId) ?? "Supplier"}: private scorecard ${scorecard.score} (grade ${scorecard.grade}) from ${delivered.length} delivered orders, ${disputedOrders} disputed order(s) and ${stat.issued} issued invoice(s).`
      : dataStatus === "PROVISIONAL"
        ? `${supplierNames.get(supplierId) ?? "Supplier"}: provisional scorecard ${scorecard.score} (grade ${scorecard.grade}) — fewer than three delivered orders; treat as indicative only.`
        : `${supplierNames.get(supplierId) ?? "Supplier"}: insufficient evidence — ${delivered.length} delivered orders and ${stat.issued} issued invoices; no performance score can be asserted.`;
    const suggestedNext = dataStatus === "INSUFFICIENT"
      ? "Collect at least three completed deliveries before comparing this supplier's performance."
      : dataStatus === "PROVISIONAL"
        ? "Use as a provisional signal alongside price, capacity and verification; do not rank it as proven performance."
        : "Use this private scorecard alongside price, capacity and verification when shortlisting; it is never a public rating.";

    briefs.push({
      supplierId,
      supplierName: supplierNames.get(supplierId) ?? "Unknown supplier",
      scorecard,
      inputs,
      dataStatus,
      confidence,
      evidence,
      brief,
      suggestedNext,
    });
  }

  if (estimatedDeliveryCount === 0 && deliveryOrderIds.length > 0) {
    unavailableReasons.push("No delivered order has an estimatedDelivery commitment; on-time rate is not determined.");
  }

  briefs.sort((a, b) => (b.dataStatus === "SUFFICIENT" ? 1 : 0) - (a.dataStatus === "SUFFICIENT" ? 1 : 0) || b.scorecard.score - a.scorecard.score || a.supplierName.localeCompare(b.supplierName));
  return {
    generatedAt: now.toISOString(),
    hotelId,
    scope: hotelId ? "HOTEL" : "TENANT",
    suppliers: briefs.slice(0, limit),
    unavailableReasons,
  };
}
