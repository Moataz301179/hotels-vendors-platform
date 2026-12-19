/**
 * Reorder surface — server-side projection of the seasonal forecast engine
 * onto a tenant-scoped product list, so a buyer or a supplier can see the
 * same reorder recommendation the algorithm produces without calling the
 * batch engine directly.
 *
 * No client-side "AI": every value here is derived from the product's own
 * recorded fields (avgDailyUsage, stockQuantity, leadTimeDays, unitPrice) and
 * the model's fixed seasonal curve. A product with zero `avgDailyUsage`
 * or a fixture-source row is skipped — the surface never fabricates demand.
 */

import { generateBatchForecast } from "@/lib/ai/forecast";
import { prisma } from "@/lib/prisma";
import type { ProductSource } from "@prisma/client";

export const FORECAST_HORIZON_DAYS = 30;

export interface ReorderCard {
  productId: string;
  sku: string;
  name: string;
  category: string;
  currentStock: number;
  leadTimeDays: number;
  estimatedCost: number | null;
  recommendedReorderQty: number | null;
  reorderUrgency: string | null;
  daysUntilStockout: number | null;
  explanation: string | null;
  month: number | null;
  season: string | null;
}

export interface ReorderSurfaceResult {
  cards: ReorderCard[];
  skippedCount: number;
  generatedAt: string;
  horizonDays: number;
  summary: { critical: number; urgent: number; soon: number; actionable: number };
}

/** Exclude fixture/sandbox rows — only real supplier records drive forecasts. */
const LIVE_PRODUCT_SOURCES = ["SUPPLIER_SYNC", "ECOMMERCE", "DROPSHIP", "MANUAL"] as const;

export async function buildReorderSurface(params: {
  tenantId: string;
  /** Supplier scope: supplierId, when the caller is a vendor. */
  supplierId?: string | null;
  /** Hotel scope: the tenant's catalogue read is supplier-neutral; no hotelId filter. */
  max?: number;
}): Promise<ReorderSurfaceResult> {
  const take = Math.min(params.max ?? 50, 200);
  const products = await prisma.product.findMany({
    where: {
      tenantId: params.tenantId,
      deletedAt: null,
      status: "ACTIVE",
      ...(params.supplierId ? { supplierId: params.supplierId } : {}),
      source: { in: LIVE_PRODUCT_SOURCES as unknown as ProductSource[] },
      avgDailyUsage: { gt: 0 },
    },
    select: {
      id: true, sku: true, name: true, category: true,
      stockQuantity: true, leadTimeDays: true, unitPrice: true, avgDailyUsage: true,
    },
    orderBy: { name: "asc" },
    take,
  });

  if (!products.length) {
    return {
      cards: [], skippedCount: 0, generatedAt: new Date().toISOString(),
      horizonDays: FORECAST_HORIZON_DAYS,
      summary: { critical: 0, urgent: 0, soon: 0, actionable: 0 },
    };
  }

  const forecasts = await generateBatchForecast({
    horizonDays: FORECAST_HORIZON_DAYS,
    products: products.map(p => ({
      sku: p.sku,
      category: p.category as Parameters<typeof generateBatchForecast>[0]["products"][0]["category"],
      avgDailyUsage: p.avgDailyUsage,
      currentStock: p.stockQuantity,
      leadTimeDays: p.leadTimeDays,
    })),
  });

  const cardBySku = new Map(forecasts.forecasts.map(f => [f.sku, f]));
  const cards: ReorderCard[] = [];
  let skipped = 0;
  for (const p of products) {
    const forecast = cardBySku.get(p.sku);
    if (!forecast) { skipped += 1; continue; }
    const cost = p.unitPrice == null ? null : Number(p.unitPrice);
    cards.push({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      currentStock: p.stockQuantity,
      leadTimeDays: p.leadTimeDays,
      estimatedCost: cost !== null ? Number((cost * forecast.recommendedReorderQty).toFixed(2)) : null,
      recommendedReorderQty: forecast.recommendedReorderQty,
      reorderUrgency: forecast.reorderUrgency,
      daysUntilStockout: Number.isFinite(forecast.daysUntilStockout) ? Math.round(forecast.daysUntilStockout) : null,
      explanation: forecast.explanation,
      month: forecast.month,
      season: forecast.season,
    });
  }

  const actionable = cards.filter(c => c.reorderUrgency && c.reorderUrgency !== "none");
  return {
    cards,
    skippedCount: skipped,
    generatedAt: forecasts.generatedAt,
    horizonDays: forecasts.horizonDays,
    summary: {
      critical: actionable.filter(c => c.reorderUrgency === "critical").length,
      urgent: actionable.filter(c => c.reorderUrgency === "urgent").length,
      soon: actionable.filter(c => c.reorderUrgency === "soon").length,
      actionable: actionable.length,
    },
  };
}
