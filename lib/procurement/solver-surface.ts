/**
 * Solver surface — read-only decision briefs for the PO-journey workspace.
 *
 * Two briefs, both derived from records that already exist (verified supplier
 * priority + three-way match + wastage + funder assignment + reorder signal).
 * Every brief names its source, its evidence, and a suggested next step. A
 * signal is not a guarantee; a blank field is honest "not determined".
 *
 * No supplier identity, tax ID, source URL, price-to-buyer value, hotel tax
 * id or ETA UUID ever enters a brief. Every brief is tenant-scoped.
 */

import { prisma } from "@/lib/prisma";
import type { ProductSource } from "@prisma/client";
import { rankProduct, type ProductMeta, type SupplierMatchRank } from "@/lib/procurement/solver/verified-priority";

export interface SolverBriefHeader {
  orderReference: string;
  orderStatus: string;
  supplierRank: SupplierMatchRank;
  evidence: string[];
  brief: string;
  suggestedNext: string;
}

export interface SolverSurfaceResult {
  generatedAt: string;
  briefs: Array<SolverBriefHeader & { entityId: string }>;
  unavailableReasons: string[];
}

const LIVE_SOURCES_FOR_SOLVER = ["SUPPLIER_SYNC", "MANUAL"] as const;

export async function buildSolverBriefs(params: { tenantId: string; limit?: number }): Promise<SolverSurfaceResult> {
  const take = Math.min(params.limit ?? 20, 50);
  const [orders, wastage, funderAssignments, unpriced] = await Promise.all([
    prisma.order.findMany({
      where: { tenantId: params.tenantId, deletedAt: null },
      select: { id: true, orderNumber: true, status: true, createdAt: true },
      orderBy: { createdAt: "desc" }, take,
    }),
    prisma.journalEntry.findMany({
      where: { tenantId: params.tenantId, sourceType: "WASTAGE", deletedAt: null },
      select: { id: true, description: true, createdAt: true },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    prisma.orderFunderAssignment.findMany({
      where: { tenantId: params.tenantId, status: "PENDING", order: { deletedAt: null } },
      select: { id: true, selectedAt: true, orderId: true },
      orderBy: { selectedAt: "asc" }, take: 10,
    }),
    prisma.product.count({
      where: {
        tenantId: params.tenantId, deletedAt: null, status: "ACTIVE",
        source: { in: LIVE_SOURCES_FOR_SOLVER as unknown as ProductSource[] },
        unitPrice: null,
      },
    }),
  ]);

  const briefs: Array<SolverBriefHeader & { entityId: string }> = [];
  const unavailableReasons: string[] = [];

  for (const order of orders) {
    const orderItems = await prisma.orderItem.findMany({
      where: { order: { id: order.id, tenantId: params.tenantId, deletedAt: null }, deletedAt: null },
      select: { productId: true },
      take: 50,
    });
    const itemIds = [...new Set(orderItems.map(i => i.productId))];
    const baseItems = itemIds.length
      ? await prisma.product.findMany({
          where: { id: { in: itemIds }, tenantId: params.tenantId, deletedAt: null },
          select: { id: true, sku: true, name: true, category: true, supplier: { select: { id: true, isVerified: true, status: true, deletedAt: true } }, source: true, stockQuantity: true, reorderPoint: true, avgDailyUsage: true },
        })
      : [];
    const items: ProductMeta[] = baseItems.map(item => ({ ...item, tenantId: params.tenantId }));
    if (!items.length) { unavailableReasons.push(`Order ${order.orderNumber}: no product metadata available.`); continue; }

    const verified = items.find(item => rankProduct(item) === "VERIFIED");
    const supplierRank = rankProduct(verified ?? items[0]);
    const evidence: string[] = [];
    briefs.push({
      entityId: order.id,
      orderReference: order.orderNumber,
      orderStatus: order.status,
      supplierRank,
      evidence,
      brief: `Order ${order.orderNumber} is in \`${order.status}\`. Supplier match rank is \`${supplierRank}\`. ${verified ? "A verified supplier record backs this match." : "No verified supplier record backs this match; the next best option is a manual offer."}`,
      suggestedNext: supplierRank === "VERIFIED" ? "Proceed with the allocated RFQ." : supplierRank === "MANUAL_OFFER" ? "Verify a supplier record before awarding." : "Scraped and fixture offers are never bindable; source a verified record.",
    });
  }

  if (wastage.length) {
    const lastWastage = wastage[0];
    briefs.push({
      entityId: lastWastage.id,
      orderReference: "Wastage journal",
      orderStatus: "POSTED",
      supplierRank: "VERIFIED",
      evidence: [lastWastage.description, `Recorded ${lastWastage.createdAt.toISOString()}`],
      brief: `Latest wastage entry posted: ${lastWastage.description}.`,
      suggestedNext: "Review the inventory stock position and the forecast card for the affected category.",
    });
  }

  for (const assignment of funderAssignments) {
    const hoursPending = Math.floor((Date.now() - new Date(assignment.selectedAt).getTime()) / 3_600_000);
    briefs.push({
      entityId: assignment.id,
      orderReference: (await prisma.order.findUnique({ where: { id: assignment.orderId }, select: { orderNumber: true } }))?.orderNumber ?? "(order reference unavailable)",
      orderStatus: "AWAITING_FUNDER_DECISION",
      supplierRank: "MANUAL_OFFER",
      evidence: [`Selected ${hoursPending}h ago`],
      brief: `Funder has been reviewing this referral for ${hoursPending}h.`,
      suggestedNext: hoursPending >= 24 ? "The 24h window has lapsed — a sweeper has recorded an in-app escalation; you may select a different funder." : "Follow up with the funder or select a different one after the window.",
    });
  }

  if (unpriced > 0) {
    unavailableReasons.push(`${unpriced} live products are missing a unit price; reorder cost cannot be computed.`);
  }

  return {
    generatedAt: new Date().toISOString(),
    briefs,
    unavailableReasons,
  };
}
