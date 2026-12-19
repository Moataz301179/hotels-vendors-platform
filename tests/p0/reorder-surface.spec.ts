import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  productFindMany: vi.fn(),
  generateBatchForecast: vi.fn(),
}));

// generateBatchForecast is called from reorder-surface via direct import; stub
// the engine so this contract only tests the surface's projection rules.
vi.mock("@/lib/ai/forecast", () => ({ generateBatchForecast: m.generateBatchForecast }));
vi.mock("@/lib/prisma", () => ({ prisma: { product: { findMany: m.productFindMany } } }));

import { buildReorderSurface, FORECAST_HORIZON_DAYS } from "@/lib/ai/reorder-surface";

const productRow = {
  id: "p-1", sku: "SKU-A", name: "Tomato 400g", category: "F_AND_B",
  stockQuantity: 40, leadTimeDays: 5, unitPrice: "12.50", avgDailyUsage: 8,
};
const forecastRow = {
  sku: "SKU-A", category: "F_AND_B", month: 12, season: "peak" as const,
  effectiveOccupancy: 0.9, baselineDaily: 8, seasonalMultiplier: 1.4, categoryMultiplier: 1.2,
  adjustedDaily: 13.4, projectedDemand: 402, daysUntilStockout: 3, recommendedReorderQty: 260,
  reorderUrgency: "critical" as const, explanation: "Stock depletes in 3 days.",
};

describe("reorder surface", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.productFindMany.mockResolvedValue([productRow]);
    m.generateBatchForecast.mockResolvedValue({
      generatedAt: new Date("2026-12-19T12:00:00Z").toISOString(),
      horizonDays: FORECAST_HORIZON_DAYS,
      summary: { totalProducts: 1, criticalCount: 1, urgentCount: 0, soonCount: 0 },
      forecasts: [forecastRow],
    });
  });

  it("excludes fixture-source rows so a sandbox product never fabricates demand", async () => {
    await buildReorderSurface({ tenantId: "tenant-a" });
    expect(m.productFindMany.mock.calls[0][0].where).toMatchObject({
      status: "ACTIVE", deletedAt: null, avgDailyUsage: { gt: 0 },
      source: { in: ["SUPPLIER_SYNC", "ECOMMERCE", "DROPSHIP", "MANUAL"] },
    });
  });

  it("projects forecast output onto cards carrying reorder qty, urgency, cost, explanations", async () => {
    const result = await buildReorderSurface({ tenantId: "tenant-a" });
    expect(result.cards).toHaveLength(1);
    expect(result.cards[0]).toMatchObject({
      productId: "p-1", sku: "SKU-A", currentStock: 40, leadTimeDays: 5,
      estimatedCost: 3250.00, recommendedReorderQty: 260, reorderUrgency: "critical",
      daysUntilStockout: 3, month: 12, season: "peak",
    });
    expect(result.summary).toEqual({ critical: 1, urgent: 0, soon: 0, actionable: 1 });
  });

  it("scopes supplier surface to its own supplierId, never the tenant scope", async () => {
    await buildReorderSurface({ tenantId: "tenant-a", supplierId: "supplier-a" });
    expect(m.productFindMany.mock.calls[0][0].where).toMatchObject({ supplierId: "supplier-a" });
  });

  it("returns an empty summary instead of guessing when the tenant has no live products", async () => {
    m.productFindMany.mockResolvedValue([]);
    const result = await buildReorderSurface({ tenantId: "tenant-a" });
    expect(result.cards).toEqual([]);
    expect(result.summary).toEqual({ critical: 0, urgent: 0, soon: 0, actionable: 0 });
    expect(m.generateBatchForecast).not.toHaveBeenCalled();
  });

  it("skips a product whose forecast is missing rather than synthesizing one", async () => {
    m.generateBatchForecast.mockResolvedValue({
      generatedAt: new Date("2026-12-19T12:00:00Z").toISOString(), horizonDays: 30,
      summary: { totalProducts: 1, criticalCount: 0, urgentCount: 0, soonCount: 0 },
      forecasts: [],
    });
    const result = await buildReorderSurface({ tenantId: "tenant-a" });
    expect(result.cards).toEqual([]);
    expect(result.skippedCount).toBe(1);
  });
});
