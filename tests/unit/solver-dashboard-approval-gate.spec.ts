import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const prismaMocks = vi.hoisted(() => ({
  productFindFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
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

import { gatePropertyPlans } from "@/lib/solver-dashboard/approval-gate";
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
  unitPrice: new Prisma.Decimal(12),
  currency: "EGP",
  minOrderQty: 1,
};

const today = new Date("2026-12-30");

beforeEach(() => {
  vi.resetAllMocks();
  mockedPropertiesForActor.mockResolvedValue([property]);
  prismaMocks.productFindFirst.mockResolvedValue(product);

  const batchData = {
    consumptionForecasts: [],
    requirementGuestNorms: [],
    requirementOpeningStocks: [],
    requirementBudgetBalances: [],
    requirementFxRates: [],
    requirementInflationIndexes: [],
    requirementShouldCosts: [],
  };
  const batch = { dataFor: () => batchData };
  mockedLoadPlanDataForGroup.mockResolvedValue(batch);
});

describe("solver approval gate", () => {
  it("returns empty results when actor has no properties", async () => {
    mockedPropertiesForActor.mockResolvedValue([]);

    const result = await gatePropertyPlans(actor);

    expect(result.summary.total).toBe(0);
    expect(result.results).toEqual([]);
  });

  it("marks a fund decision as APPROVABLE when within budget", async () => {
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
      consumptionForecasts: [],
      requirementGuestNorms: [],
      requirementOpeningStocks: [],
      requirementBudgetBalances: [
        { propertyId: "prop-1", asOfDay: today, periodStart: today, periodEnd: new Date("2026-12-31"), currency: "EGP", available: new Prisma.Decimal(1000) },
      ],
      requirementFxRates: [],
      requirementInflationIndexes: [],
      requirementShouldCosts: [],
    };
    const batch = { dataFor: () => batchData };
    mockedLoadPlanDataForGroup.mockResolvedValue(batch);

    const result = await gatePropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      if (r.original.decision === "fund") {
        expect(r.gate).toBe("APPROVABLE");
        expect(r.reason).toContain("within budget");
      }
    }
  });

  it("marks a non-fund decision as NOT_APPROVABLE", async () => {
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
          decision: "defer",
          impact: "Exceeds period budget.",
          evidence: { leadTimeDays: 1, orderBy: "2026-12-30", budgetCurrency: "EGP", fxRate: 1 },
        },
      ],
    });

    const batchData = {
      consumptionForecasts: [],
      requirementGuestNorms: [],
      requirementOpeningStocks: [],
      requirementBudgetBalances: [
        { propertyId: "prop-1", asOfDay: today, periodStart: today, periodEnd: new Date("2026-12-31"), currency: "EGP", available: new Prisma.Decimal(1000) },
      ],
      requirementFxRates: [],
      requirementInflationIndexes: [],
      requirementShouldCosts: [],
    };
    const batch = { dataFor: () => batchData };
    mockedLoadPlanDataForGroup.mockResolvedValue(batch);

    const result = await gatePropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      if (r.original.decision === "defer" || r.original.decision === "flag") {
        expect(r.gate).toBe("NOT_APPROVABLE");
        expect(r.reason).toContain("decision is");
      }
    }
  });

  it("marks MISSING_INPUTS when product metadata is missing", async () => {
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

    prismaMocks.productFindFirst.mockResolvedValue(null);

    const result = await gatePropertyPlans(actor);

    expect(result.summary.total).toBeGreaterThan(0);
    for (const r of result.results) {
      expect(r.gate).toBe("MISSING_INPUTS");
      expect(r.reason).toBe("product metadata not found");
    }
  });
});
