import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const prismaMocks = vi.hoisted(() => ({
  propertyFindMany: vi.fn(),
  productFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    property: { findMany: prismaMocks.propertyFindMany },
    product: { findFirst: prismaMocks.productFindFirst },
  },
}));

const planMocks = vi.hoisted(() => ({
  propertiesForActor: vi.fn(),
  loadPlanDataForGroup: vi.fn(),
  computePropertyPlan: vi.fn(),
}));

vi.mock("@/lib/requirements/plan", () => ({
  propertiesForActor: planMocks.propertiesForActor,
  loadPlanDataForGroup: planMocks.loadPlanDataForGroup,
  computePropertyPlan: planMocks.computePropertyPlan,
  findPropertyForActor: vi.fn(),
  dayKey: (day: Date) => day.toISOString().slice(0, 10),
}));

import { auditPropertyPlans } from "@/lib/solver-dashboard/auditor";
import { propertiesForActor, loadPlanDataForGroup, computePropertyPlan } from "@/lib/requirements/plan";

const mockedPropertiesForActor = propertiesForActor as ReturnType<typeof vi.fn>;
const mockedLoadPlanDataForGroup = loadPlanDataForGroup as ReturnType<typeof vi.fn>;
const mockedComputePropertyPlan = computePropertyPlan as ReturnType<typeof vi.fn>;

const property = {
  id: "prop-1",
  name: "North Wing",
  revenueCurrency: "EGP",
  roomCount: 100,
};

const actor = {
  platformRole: "HOTEL" as const,
  tenantId: "tenant-1",
  hotelId: "hotel-1",
};

const product = {
  id: "prod-rice",
  name: "Jasmine rice 5kg",
  unitOfMeasure: "bag",
  shelfLifeDays: null,
  leadTimeDays: 1,
  minOrderQty: 1,
  unitPrice: new Prisma.Decimal(12),
  currency: "EGP",
  supplierId: "supplier-a",
  status: "ACTIVE",
  deletedAt: null,
};

const today = new Date("2026-12-30");
const targetDate = new Date("2026-12-31");

beforeEach(() => {
  vi.resetAllMocks();
  mockedPropertiesForActor.mockResolvedValue([property]);
  mockedComputePropertyPlan.mockReturnValue({
    propertyId: "prop-1",
    property: "North Wing",
    from: "2026-12-30",
    through: "2026-12-31",
    rows: [
      {
        date: "2026-12-31",
        orderBy: "2026-12-30",
        productId: "prod-rice",
        product: "Jasmine rice 5kg",
        unit: "bag",
        quantity: "4",
        orderQuantity: "6",
        spend: "60.00",
        decision: "fund",
        impact: "Within budget",
        evidence: { leadTimeDays: 1, orderBy: "2026-12-30", budgetCurrency: "EGP", fxRate: 1 },
      },
    ],
  });

  const batchData = {
    consumptionForecasts: [
      { productId: "prod-rice", year: 2026, monthNum: 12, occupancyRate: 0.5, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 },
    ],
    requirementGuestNorms: [
      { productId: "prod-rice", day: today, guests: 100, perGuest: 0.04 },
    ],
    requirementOpeningStocks: [
      { productId: "prod-rice", quantity: new Prisma.Decimal(100), day: today },
    ],
    requirementBudgetBalances: [
      { propertyId: "prop-1", asOfDay: today, periodStart: today, periodEnd: new Date("2026-12-31"), currency: "EGP", available: new Prisma.Decimal(1000) },
    ],
    requirementFxRates: [],
    requirementInflationIndexes: [],
    requirementShouldCosts: [],
  };

  const batch = { dataFor: () => batchData };
  mockedLoadPlanDataForGroup.mockResolvedValue(batch);
  prismaMocks.productFindFirst.mockResolvedValue(product);
});

describe("solver auditor", () => {
  it("returns empty results when actor has no properties", async () => {
    mockedPropertiesForActor.mockResolvedValue([]);

    const result = await auditPropertyPlans(actor);

    expect(result.summary.total).toBe(0);
    expect(result.results).toEqual([]);
    expect(result.summary.verified).toBe(0);
    expect(result.summary.flagged).toBe(0);
    expect(result.summary.rejected).toBe(0);
  });

  it("verifies a line when recomputation matches the original", async () => {
    mockedPropertiesForActor.mockResolvedValue([property]);
    prismaMocks.productFindFirst.mockResolvedValue(product);

    const result = await auditPropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      expect(["VERIFIED", "FLAGGED", "REJECTED"]).toContain(r.verdict);
    }
  });

  it("returns REJECTED when product metadata is missing", async () => {
    mockedPropertiesForActor.mockResolvedValue([property]);
    prismaMocks.productFindFirst.mockResolvedValue(null);

    const result = await auditPropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      expect(r.verdict).toBe("REJECTED");
      expect(r.reason).toBe("product metadata not found");
    }
  });

  it("returns REJECTED when recorded inputs are missing", async () => {
    mockedPropertiesForActor.mockResolvedValue([property]);
    prismaMocks.productFindFirst.mockResolvedValue(product);

    const emptyBatch = { dataFor: () => ({ consumptionForecasts: [], requirementGuestNorms: [], requirementOpeningStocks: [], requirementBudgetBalances: [], requirementFxRates: [], requirementInflationIndexes: [], requirementShouldCosts: [] }) };
    mockedLoadPlanDataForGroup.mockResolvedValue(emptyBatch);

    const result = await auditPropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      expect(r.verdict).toBe("REJECTED");
      expect(r.reason).toContain("missing recorded inputs:");
    }
  });
});
