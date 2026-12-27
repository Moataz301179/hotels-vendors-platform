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
    requirementInflationIndex: { findFirst: vi.fn() },
    requirementShouldCost: { findMany: vi.fn() },
  },
}));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));

import { groupPlan } from "@/lib/requirements/group";

const decimal = (n: number) => new Prisma.Decimal(n);
const start = new Date("2026-12-30T00:00:00.000Z");

function planFixture(property: { id: string; name: string; city: string; roomCount: number }) {
  const product = { name: "Towels", unitOfMeasure: "piece", unitPrice: decimal(2), currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, minOrderQty: 1, updatedAt: new Date("2026-12-01") };
  const forecast = { productId: "towel", product, occupancyRate: 0.5, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 };
  const budget = { currency: "EGP", available: decimal(20), periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") };
  return {
    property: { ...property, tenantId: "own", hotelId: "hotel", revenueCurrency: null },
    transactions: [
      [{ ...forecast, id: "dec", year: 2026, monthNum: 12 }, { ...forecast, id: "jan", year: 2027, monthNum: 1 }],
      [{ productId: "towel", quantity: decimal(12) }],
      [{ productId: "towel", day: new Date("2026-12-31"), guests: 8, perGuest: decimal(2), product }],
      [{ ...budget }, { ...budget, periodStart: new Date("2027-01-01"), periodEnd: new Date("2027-01-31") }],
      [{ id: "delivery", productId: "towel", quantity: 9, receivedQuantity: 3, order: { estimatedDelivery: new Date("2026-12-31"), deliveryDate: new Date("2026-12-30") } }],
      [],
      { asOfDay: new Date("2026-12-01"), annualRate: decimal(0), source: "test" },
      [{ productId: "towel", unitCost: decimal(2), currency: "EGP", asOfDay: new Date("2026-12-01"), source: "test" }],
    ],
  };
}

const hotelActor = { tenantId: "own", platformRole: "HOTEL", hotelId: null };

beforeEach(() => vi.resetAllMocks());

describe("group plan", () => {
  it("summarises every property the organisation may reach in one view, with spend per currency", async () => {
    const a = planFixture({ id: "p-a", name: "Hurghada Resort", city: "Hurghada", roomCount: 10 });
    const b = planFixture({ id: "p-b", name: "Sharm Retreat", city: "Sharm El-Sheikh", roomCount: 10 });
    mocks.propertyFindMany.mockResolvedValue([
      { id: "p-a", name: "Hurghada Resort", city: "Hurghada", roomCount: 10 },
      { id: "p-b", name: "Sharm Retreat", city: "Sharm El-Sheikh", roomCount: 10 },
    ]);
    mocks.propertyFindFirst.mockImplementation(async ({ where }: { where: { id: string } }) => (where.id === "p-a" ? a.property : where.id === "p-b" ? b.property : null));
    mocks.transaction.mockResolvedValueOnce(a.transactions).mockResolvedValueOnce(b.transactions);

    const group = await groupPlan(hotelActor, start);

    expect(group.properties.map((property) => [property.property, property.rows, property.fund, property.defer, property.flag])).toEqual([
      ["Hurghada Resort", 7, 3, 4, 0],
      ["Sharm Retreat", 7, 3, 4, 0],
    ]);
    expect(group.properties[0].spendByCurrency).toEqual({ EGP: "36.00" });
    expect(group.totals).toEqual({ properties: 2, rows: 14, fund: 6, defer: 8, flag: 0, spendByCurrency: { EGP: "72.00" } });
    expect(mocks.propertyFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "own", deletedAt: null });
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
});
