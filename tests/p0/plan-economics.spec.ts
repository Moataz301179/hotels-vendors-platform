import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { agePrice, convertCurrency, resolveFx } from "@/lib/requirements/engine";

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
const egpBudgets = (available: number) => [
  { propertyId: "central", tenantId: "own", currency: "EGP", available: decimal(available), periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") },
  { propertyId: "central", tenantId: "own", currency: "EGP", available: decimal(available), periodStart: new Date("2027-01-01"), periodEnd: new Date("2027-01-31") },
];
const zeroInflation = { propertyId: "central", tenantId: "own", asOfDay: new Date("2026-12-01"), annualRate: decimal(0), source: "test" };
const egpBaseline = (unitCost: number) => [{ propertyId: "central", tenantId: "own", productId: "p1", unitCost: decimal(unitCost), currency: "EGP", asOfDay: new Date("2026-12-01"), source: "test" }];

type Setup = {
  product?: Record<string, unknown>;
  property?: Record<string, unknown>;
  forecast?: Record<string, unknown>;
  budgets?: unknown[];
  fx?: unknown[];
  inflation?: unknown;
  shouldCosts?: unknown[];
};

async function runPlan(setup: Setup = {}) {
  const product = { name: "Item", unitOfMeasure: "unit", unitPrice: decimal(10), currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, minOrderQty: 1, updatedAt: new Date("2026-12-01T00:00:00.000Z"), ...setup.product };
  const forecast = { tenantId: "own", hotelId: "hotel", productId: "p1", product, occupancyRate: 1, consumptionPerOccupiedRoom: 10, seasonalityFactor: 1, ...setup.forecast };
  mocks.property.mockResolvedValue({ id: "central", tenantId: "own", hotelId: "hotel", name: "Central", roomCount: 1, revenueCurrency: null, ...setup.property });
  mocks.transaction.mockResolvedValue([
    [{ ...forecast, id: "f-dec", year: 2026, monthNum: 12 }, { ...forecast, id: "f-jan", year: 2027, monthNum: 1 }],
    [{ propertyId: "central", tenantId: "own", productId: "p1", quantity: decimal(0) }],
    [],
    setup.budgets ?? egpBudgets(10_000),
    [],
    (setup.fx ?? []).map((row) => ({ propertyId: "central", tenantId: "own", ...(row as Record<string, unknown>) })),
    setup.inflation === undefined ? [zeroInflation] : setup.inflation === null ? [] : [{ ...zeroInflation, ...(setup.inflation as Record<string, unknown>) }],
    (setup.shouldCosts ?? egpBaseline(10)).map((row) => ({ propertyId: "central", tenantId: "own", ...(row as Record<string, unknown>) })),
  ]);
  const plan = await propertyPlan(actor, "central", start);
  if (!plan) throw new Error("plan missing");
  return plan;
}

beforeEach(() => vi.resetAllMocks());

describe("conversion and ageing helpers", () => {
  const rows = [
    { fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-20"), rate: decimal(48.5), source: "CBE 20th" },
    { fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-27"), rate: decimal(47), source: "CBE 27th" },
  ];

  it("picks the latest recorded rate on or before the date, and its inverse for the reverse pair", () => {
    expect(resolveFx(rows, "USD", "EGP", "2026-12-27")).toMatchObject({ asOfDay: "2026-12-27", source: "CBE 27th", inverted: false });
    expect(resolveFx(rows, "USD", "EGP", "2026-12-26")?.rate.toString()).toBe("48.5");
    const inverse = resolveFx(rows, "EGP", "USD", "2026-12-27")!;
    expect(inverse.inverted).toBe(true);
    expect(inverse.rate.times(47).toDecimalPlaces(10).toString()).toBe("1");
    expect(resolveFx(rows, "USD", "EGP", "2026-12-19")).toBeNull();
    expect(resolveFx(rows, "EUR", "EGP", "2026-12-27")).toBeNull();
    expect(resolveFx(rows, "egp", "EGP", "2026-12-27")?.rate.toString()).toBe("1");
  });

  it("converts only with a recorded quote and never guesses a cross-currency amount", () => {
    expect(convertCurrency(decimal(100), "EGP", "EGP", null)?.toString()).toBe("100");
    expect(convertCurrency(decimal(10), "USD", "EGP", resolveFx(rows, "USD", "EGP", "2026-12-27"))?.toString()).toBe("470");
    expect(convertCurrency(decimal(10), "USD", "EGP", null)).toBeNull();
  });

  it("ages a price by whole months at the recorded annual rate", () => {
    expect(agePrice(decimal(10), new Date("2026-06-15T00:00:00.000Z"), new Date("2026-12-27T00:00:00.000Z"), decimal(0.21)).toDecimalPlaces(6).toString()).toBe("11");
    expect(agePrice(decimal(10), new Date("2026-12-01T00:00:00.000Z"), new Date("2026-12-27T00:00:00.000Z"), decimal(0.21)).toString()).toBe("10");
    expect(agePrice(decimal(10), new Date("2026-06-15T00:00:00.000Z"), new Date("2026-12-27T00:00:00.000Z"), decimal(0)).toString()).toBe("10");
  });
});

describe("currency in the plan", () => {
  it("prices a USD product against an EGP budget at the recorded rate", async () => {
    const plan = await runPlan({
      product: { currency: "USD" },
      budgets: egpBudgets(6000),
      fx: [{ fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-27"), rate: decimal(48.5), source: "CBE" }],
      shouldCosts: [{ productId: "p1", unitCost: decimal(10), currency: "USD", asOfDay: new Date("2026-12-01"), source: "test" }],
    });
    expect(plan.rows[0]).toMatchObject({ decision: "fund" });
    expect(plan.rows[0].evidence).toMatchObject({ fxRate: "48.5", fxSource: "CBE", fxAsOfDay: "2026-12-27", fxInverted: false, savingsVsBaseline: "0", baselineCurrency: "EGP" });
    // 4850 of the 6000 EGP budget is spent, so the second day cannot be funded.
    expect(plan.rows[1].decision).toBe("defer");
  });

  it("flags a foreign-currency line when no rate has been recorded", async () => {
    const plan = await runPlan({ product: { currency: "USD" }, fx: [] });
    expect(plan.rows[0].decision).toBe("flag");
    expect(plan.rows[0].impact).toContain("No recorded exchange rate from USD to EGP");
  });

  it("states the cost in the hotel's revenue currency when it earns FX", async () => {
    const plan = await runPlan({
      property: { revenueCurrency: "USD" },
      fx: [{ fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-27"), rate: decimal(50), source: "CBE" }],
    });
    expect(plan.rows[0].decision).toBe("fund");
    expect(plan.rows[0].evidence).toMatchObject({ revenueCurrency: "USD", fxToRevenue: "0.02", revenueCost: "2" });
    expect(plan.rows[0].impact).toContain("Cost in revenue currency (USD): 2.");
  });

  it("flags when the revenue currency cannot be stated at a recorded rate", async () => {
    const plan = await runPlan({ property: { revenueCurrency: "USD" }, fx: [] });
    expect(plan.rows[0].decision).toBe("flag");
    expect(plan.rows[0].impact).toContain("No recorded exchange rate from EGP to USD");
  });
});

describe("price ageing in the plan", () => {
  it("ages the product price to the delivery month and compares it with the baseline", async () => {
    const plan = await runPlan({
      product: { updatedAt: new Date("2026-06-15T00:00:00.000Z") },
      forecast: { consumptionPerOccupiedRoom: 1 },
      budgets: egpBudgets(12),
      inflation: { propertyId: "central", tenantId: "own", asOfDay: new Date("2026-12-01"), annualRate: decimal(0.21), source: "CAPMAS" },
      shouldCosts: egpBaseline(12),
    });
    expect(plan.rows[0].decision).toBe("fund");
    expect(plan.rows[0].evidence).toMatchObject({ agedUnitPrice: "11", inflationRate: "0.21", shouldCost: "12", savingsVsBaseline: "1", baselineCurrency: "EGP" });
    expect(plan.rows[0].impact).toContain("Saving vs should-cost: 1 EGP.");
    // 11 of the 12 EGP budget is spent on day one, so day two defers.
    expect(plan.rows[1].decision).toBe("defer");
  });

  it("flags a purchase when no inflation index is recorded", async () => {
    const plan = await runPlan({ inflation: null });
    expect(plan.rows[0].decision).toBe("flag");
    expect(plan.rows[0].impact).toContain("inflation index");
  });
});

describe("should-cost baseline in the plan", () => {
  it("flags a purchase when no should-cost baseline has been recorded", async () => {
    const plan = await runPlan({ shouldCosts: [] });
    expect(plan.rows[0].decision).toBe("flag");
    expect(plan.rows[0].impact).toContain("should-cost baseline");
  });

  it("converts a baseline recorded in another currency before comparing", async () => {
    const plan = await runPlan({
      product: { currency: "USD" },
      fx: [{ fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-27"), rate: decimal(50), source: "CBE" }],
      shouldCosts: [{ productId: "p1", unitCost: decimal(12), currency: "USD", asOfDay: new Date("2026-12-01"), source: "test" }],
    });
    expect(plan.rows[0].decision).toBe("fund");
    // Baseline 12 USD = 600 EGP vs price 10 USD = 500 EGP; quantity 10 saves 1000 EGP.
    expect(plan.rows[0].evidence).toMatchObject({ shouldCostCurrency: "USD", shouldCostFxRate: "50", savingsVsBaseline: "1000" });
  });
});

describe("minimum order quantity in the plan", () => {
  it("raises the purchase to the supplier minimum and carries the excess", async () => {
    const plan = await runPlan({ product: { minOrderQty: 25 } });
    expect(plan.rows.map((row) => row.quantity)).toEqual(["10", "0", "5", "0", "0", "10", "0"]);
    expect(plan.rows.map((row) => row.orderQuantity)).toEqual(["25", "0", "25", "0", "0", "25", "0"]);
    expect(plan.rows.every((row) => row.decision === "fund")).toBe(true);
    expect(plan.rows[0].evidence).toMatchObject({ minOrderQty: 25, orderQuantity: "25" });
  });
});

describe("property scope", () => {
  it("refuses to plan for an unbound non-group hotel actor without querying the database", async () => {
    const unbound = { tenantId: "own", platformRole: "HOTEL", hotelId: null, role: "CLERK" };
    await expect(propertyPlan(unbound, "central", start)).resolves.toBeNull();
    expect(mocks.property).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
