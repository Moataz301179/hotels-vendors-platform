import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({ propertyFindMany: vi.fn(), propertyFindFirst: vi.fn(), transaction: vi.fn(), managed: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    property: { findMany: mocks.propertyFindMany, findFirst: mocks.propertyFindFirst },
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
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));

import { groupPlan } from "@/lib/requirements/group";

const decimal = (n: number) => new Prisma.Decimal(n);
const start = new Date("2026-12-30T00:00:00.000Z");

function planFixture(property: { id: string; name: string; city: string; roomCount: number }) {
  const product = { name: "Towels", unitOfMeasure: "piece", unitPrice: decimal(2), currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, minOrderQty: 1, updatedAt: new Date("2026-12-01") };
  const forecast = { tenantId: "own", hotelId: "hotel", productId: "towel", product, occupancyRate: 0.5, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 };
  const budget = { propertyId: property.id, tenantId: "own", currency: "EGP", available: decimal(20), periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") };
  return {
    property: { ...property, tenantId: "own", hotelId: "hotel", revenueCurrency: null },
    data: {
      forecasts: [{ ...forecast, id: `${property.id}-dec`, year: 2026, monthNum: 12 }, { ...forecast, id: `${property.id}-jan`, year: 2027, monthNum: 1 }],
      stocks: [{ propertyId: property.id, tenantId: "own", productId: "towel", quantity: decimal(12) }],
      guests: [{ propertyId: property.id, tenantId: "own", productId: "towel", day: new Date("2026-12-31"), guests: 8, perGuest: decimal(2), product }],
      budgets: [{ ...budget }, { ...budget, periodStart: new Date("2027-01-01"), periodEnd: new Date("2027-01-31") }],
      deliveries: [{ id: "delivery", productId: "towel", quantity: 9, receivedQuantity: 3, order: { estimatedDelivery: new Date("2026-12-31"), deliveryDate: new Date("2026-12-30"), propertyId: property.id, tenantId: "own" } }],
      fxRates: [],
      inflation: [{ propertyId: property.id, tenantId: "own", asOfDay: new Date("2026-12-01"), annualRate: decimal(0), source: "test" }],
      shouldCosts: [{ propertyId: property.id, tenantId: "own", productId: "towel", unitCost: decimal(2), currency: "EGP", asOfDay: new Date("2026-12-01"), source: "test" }],
    },
  };
}

const hotelActor = { tenantId: "own", platformRole: "HOTEL", hotelId: null, role: "OWNER" };

beforeEach(() => vi.resetAllMocks());

describe("group plan", () => {
  it("summarises every property the organisation may reach in one view, with spend per currency", async () => {
    const a = planFixture({ id: "p-a", name: "Hurghada Resort", city: "Hurghada", roomCount: 10 });
    const b = planFixture({ id: "p-b", name: "Sharm Retreat", city: "Sharm El-Sheikh", roomCount: 10 });
    mocks.propertyFindMany.mockResolvedValue([a.property, b.property]);
    mocks.transaction.mockResolvedValue([
      // Forecasts are hotel-level: one shared hotel bucket, deduplicated on load.
      a.data.forecasts.slice(0, 1).concat(a.data.forecasts.slice(1, 2)),
      [...a.data.stocks, ...b.data.stocks],
      [...a.data.guests, ...b.data.guests],
      [...a.data.budgets, ...b.data.budgets],
      [...a.data.deliveries, ...b.data.deliveries],
      [],
      [...a.data.inflation, ...b.data.inflation],
      [...a.data.shouldCosts, ...b.data.shouldCosts],
    ]);

    const group = await groupPlan(hotelActor, start);

    expect(group.properties.map((property) => [property.property, property.rows, property.fund, property.defer, property.flag])).toEqual([
      ["Hurghada Resort", 7, 3, 4, 0],
      ["Sharm Retreat", 7, 3, 4, 0],
    ]);
    expect(group.properties[0].spendByCurrency).toEqual({ EGP: "36.00" });
    expect(group.totals).toEqual({ properties: 2, rows: 14, fund: 6, defer: 8, flag: 0, spendByCurrency: { EGP: "72.00" } });
    expect(mocks.propertyFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "own", deletedAt: null });
    // One batched transaction for the whole group, not one per property.
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.managed).not.toHaveBeenCalled();
  });

  it("keeps a hotel-bound actor to its own hotel's properties", async () => {
    mocks.propertyFindMany.mockResolvedValue([]);
    const group = await groupPlan({ ...hotelActor, hotelId: "hotel-1" }, start);
    expect(group.properties).toEqual([]);
    expect(group.totals.properties).toBe(0);
    expect(mocks.propertyFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "own", hotelId: "hotel-1", deletedAt: null });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("returns no properties for a role that is not a hotel or managed admin", async () => {
    const group = await groupPlan({ tenantId: "own", platformRole: "SUPPLIER" }, start);
    expect(group.properties).toEqual([]);
    expect(group.totals.spendByCurrency).toEqual({});
    expect(mocks.propertyFindMany).not.toHaveBeenCalled();
  });

  it("denies an unbound non-group hotel actor instead of widening to every tenant property", async () => {
    const group = await groupPlan({ tenantId: "own", platformRole: "HOTEL", hotelId: null, role: "CLERK" }, start);
    expect(group.properties).toEqual([]);
    expect(group.totals.properties).toBe(0);
    expect(mocks.propertyFindMany).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
