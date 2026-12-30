import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { consumeDatedSupply } from "@/lib/requirements/engine";

const mocks = vi.hoisted(() => ({ transaction: vi.fn(), property: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    property: { findFirst: mocks.property },
    $transaction: mocks.transaction,
    consumptionForecast: { findMany: vi.fn() },
    requirementGuestNorm: { findMany: vi.fn() },
    requirementOpeningStock: { findMany: vi.fn() },
    requirementBudgetBalance: { findMany: vi.fn() },
    orderItem: { findMany: vi.fn() },
    requirementFxRate: { findMany: vi.fn() },
    requirementInflationIndex: { findMany: vi.fn() },
    requirementShouldCost: { findMany: vi.fn() },
  },
}));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: vi.fn() }));

import { propertyPlan } from "@/lib/requirements/plan";

const decimal = (n: number) => new Prisma.Decimal(n);
const actor = { tenantId: "own", platformRole: "HOTEL", hotelId: "hotel" };
const start = new Date("2026-12-27T00:00:00.000Z");
const budgets = [
  { propertyId: "central", tenantId: "own", currency: "EGP", available: decimal(1000), periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") },
  { propertyId: "central", tenantId: "own", currency: "EGP", available: decimal(1000), periodStart: new Date("2027-01-01"), periodEnd: new Date("2027-01-31") },
];
const inflation = { propertyId: "central", tenantId: "own", asOfDay: new Date("2026-12-01"), annualRate: decimal(0), source: "test" };

function forecast(product: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return { tenantId: "own", hotelId: "hotel", productId: "p1", product: { name: "Item", unitOfMeasure: "unit", unitPrice: decimal(1), currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, ...product }, occupancyRate: 1, consumptionPerOccupiedRoom: 10, seasonalityFactor: 1, ...extra };
}

async function runPlan(product: Record<string, unknown>, options: { openingStock?: number; forecastExtra?: Record<string, unknown>; arrivals?: unknown[] } = {}) {
  mocks.property.mockResolvedValue({ id: "central", tenantId: "own", hotelId: "hotel", name: "Central", roomCount: 1, revenueCurrency: null });
  mocks.transaction.mockResolvedValue([
    [{ ...forecast(product, options.forecastExtra), id: "f1", year: 2026, monthNum: 12 }, { ...forecast(product, options.forecastExtra), id: "f2", year: 2027, monthNum: 1 }],
    options.openingStock === undefined ? [] : [{ propertyId: "central", tenantId: "own", productId: "p1", quantity: decimal(options.openingStock) }],
    [],
    budgets,
    (options.arrivals as Array<Record<string, unknown>> ?? []).map((row) => ({ ...row, order: { ...(row.order as Record<string, unknown>), propertyId: "central", tenantId: "own" } })),
    [],
    [inflation],
    [{ propertyId: "central", tenantId: "own", productId: "p1", unitCost: decimal(1), currency: "EGP", asOfDay: new Date("2026-12-01"), source: "test" }],
  ]);
  const plan = await propertyPlan(actor, "central", start);
  if (!plan) throw new Error("plan missing");
  return plan;
}

beforeEach(() => vi.resetAllMocks());

describe("dated supply lots", () => {
  it("treats a lot expiring before the day as waste and consumes earliest expiry first", () => {
    const result = consumeDatedSupply("2026-12-27", decimal(6), [
      { quantity: decimal(4), expiresOn: "2026-12-26" },
      { quantity: decimal(4), expiresOn: "2026-12-28" },
      { quantity: decimal(5), expiresOn: null },
    ])!;
    expect(result.expired.toString()).toBe("4");
    expect(result.quantity.toString()).toBe("0");
    expect(result.carry.toString()).toBe("3");
    expect(result.remaining).toEqual([{ quantity: decimal(3), expiresOn: null }]);
  });

  it("keeps a lot usable on its expiry day and reports the uncovered shortfall", () => {
    const result = consumeDatedSupply("2026-12-27", decimal(10), [{ quantity: decimal(4), expiresOn: "2026-12-27" }])!;
    expect(result.expired.toString()).toBe("0");
    expect(result.quantity.toString()).toBe("6");
    expect(result.carry.toString()).toBe("0");
  });

  it("refuses negative demand or supply instead of guessing", () => {
    expect(consumeDatedSupply("2026-12-27", decimal(-1), [])).toBeNull();
    expect(consumeDatedSupply("2026-12-27", decimal(1), [{ quantity: decimal(-2), expiresOn: null }])).toBeNull();
  });
});

describe("shelf life in the plan", () => {
  it("expires opening stock at its shelf life and states the waste", async () => {
    const plan = await runPlan({ name: "Milk", unitOfMeasure: "litre", shelfLifeDays: 2 }, { openingStock: 35 });
    expect(plan.rows.map((row) => row.quantity)).toEqual(["0", "0", "0", "10", "10", "10", "10"]);
    expect(plan.rows[3].impact).toContain("5 litre expires before it can be consumed.");
    expect(plan.rows[3].evidence).toMatchObject({ shelfLifeDays: 2, expiredToday: "5" });
  });

  it("lets durable stock carry without expiry", async () => {
    const plan = await runPlan({ name: "Milk", unitOfMeasure: "litre", shelfLifeDays: null }, { openingStock: 35 });
    expect(plan.rows.map((row) => row.quantity)).toEqual(["0", "0", "0", "5", "10", "10", "10"]);
    expect(plan.rows[3].impact).not.toContain("expires");
    expect(plan.rows[3].evidence).toMatchObject({ shelfLifeDays: null, expiredToday: null });
  });

  it("expires an inbound delivery from its delivery date, not from today", async () => {
    // Delivery arrives on day 2 with shelf life 1: usable day 2 and day 3, waste on day 4.
    const plan = await runPlan({ name: "Yoghurt", unitOfMeasure: "cup", shelfLifeDays: 1 }, {
      openingStock: 0,
      arrivals: [{ id: "delivery", productId: "p1", quantity: 25, receivedQuantity: 0, order: { estimatedDelivery: new Date("2026-12-29"), deliveryDate: start } }],
    });
    expect(plan.rows.map((row) => row.quantity)).toEqual(["10", "10", "0", "0", "10", "10", "10"]);
    expect(plan.rows[4].evidence).toMatchObject({ expiredToday: "5", shelfLifeDays: 1 });
    expect(plan.rows[4].impact).toContain("expires before it can be consumed.");
  });
});

describe("seasonality in the plan", () => {
  it("scales the room-based norm by the recorded seasonal factor", async () => {
    const plan = await runPlan({ name: "Towels", unitOfMeasure: "piece" }, { openingStock: 0, forecastExtra: { occupancyRate: 1, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1.5 } });
    expect(plan.rows.map((row) => row.quantity)).toEqual(Array(7).fill("3"));
    expect(plan.rows[0].evidence).toMatchObject({ seasonalityFactor: 1.5 });
  });

  it("treats an ordinary month as the unscaled norm", async () => {
    const plan = await runPlan({ name: "Towels", unitOfMeasure: "piece" }, { openingStock: 0, forecastExtra: { occupancyRate: 1, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 } });
    expect(plan.rows.map((row) => row.quantity)).toEqual(Array(7).fill("2"));
  });
});

describe("lead time in the plan", () => {
  it("gives the order-by date and flags a purchase whose lead time has already passed", async () => {
    const plan = await runPlan({ name: "Towels", unitOfMeasure: "piece", leadTimeDays: 3 }, { openingStock: 0 });
    expect(plan.rows.map((row) => row.orderBy).slice(0, 5)).toEqual(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"]);
    expect(plan.rows.map((row) => row.decision)).toEqual(["flag", "flag", "flag", "fund", "fund", "fund", "fund"]);
    expect(plan.rows[0].impact).toContain("must be ordered by 2026-12-24, which has passed");
    expect(plan.rows[0].evidence).toMatchObject({ leadTimeDays: 3, orderBy: "2026-12-24" });
    expect(plan.rows[3].decision).toBe("fund");
  });

  it("does not flag a line when no purchase is needed or there is no lead time", async () => {
    const covered = await runPlan({ name: "Towels", unitOfMeasure: "piece", leadTimeDays: 3 }, { openingStock: 100 });
    expect(covered.rows.every((row) => row.decision === "fund" && row.quantity === "0")).toBe(true);
    const immediate = await runPlan({ name: "Towels", unitOfMeasure: "piece", leadTimeDays: 0 }, { openingStock: 0 });
    expect(immediate.rows.every((row) => row.decision === "fund" && row.orderBy === row.date)).toBe(true);
  });
});
