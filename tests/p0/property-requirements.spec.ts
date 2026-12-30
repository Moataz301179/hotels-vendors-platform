import { describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";
import { budgetGate, requirement } from "@/lib/requirements/engine";
import { propertyPlan } from "@/lib/requirements/plan";
import { GET } from "@/app/api/v2/properties/[propertyId]/requirements/route";

const mocks = vi.hoisted(() => ({ actor: vi.fn(), transaction: vi.fn(), property: vi.fn(), managed: vi.fn() }));
vi.mock("@/lib/v2-auth", () => ({ getActor: mocks.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  property: { findFirst: mocks.property }, $transaction: mocks.transaction,
  consumptionForecast: { findMany: vi.fn() }, requirementGuestNorm: { findMany: vi.fn() },
  requirementOpeningStock: { findMany: vi.fn() }, requirementBudgetBalance: { findMany: vi.fn() },
  orderItem: { findMany: vi.fn() },
  requirementFxRate: { findMany: vi.fn() }, requirementInflationIndex: { findMany: vi.fn() },
  requirementShouldCost: { findMany: vi.fn() },
} }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));
vi.mock("@/lib/auth/rbac", () => ({
  PermissionDeniedError: class PermissionDeniedError extends Error {},
  requirePermission: vi.fn().mockResolvedValue(undefined),
}));
const decimal = (n: number) => new Prisma.Decimal(n);

describe("property requirements", () => {
  it("nets room demand against stock and inbound units", () => {
    expect(requirement({ occupiedRooms: 30, perRoom: 1.5 }, 7, 10)?.quantity.toString()).toBe("28");
  });
  it("uses the guest norm and carries only unused stock to tomorrow", () => {
    const first = requirement({ guests: 12, perGuest: 2 }, 30, 0)!;
    expect(first.quantity.toString()).toBe("0");
    expect(requirement({ guests: 12, perGuest: 2 }, first.carry, 0)?.quantity.toString()).toBe("18");
  });
  it.each([[20, "fund"], [19, "defer"], [null, "flag"]] as const)("gates the requirement with balance %s", (amount, expected) => {
    const gate = budgetGate(decimal(4), 5, amount === null ? null : decimal(amount));
    expect(gate.decision).toBe(expected);
    expect(gate.impact).toMatch(/service/i);
  });
  it.each(["HOTEL", "ADMIN"])("refuses another tenant at the endpoint for %s", async role => {
    mocks.actor.mockResolvedValue({ platformRole: role, tenantId: "own", hotelId: role === "HOTEL" ? "hotel" : null });
    mocks.managed.mockResolvedValue([{ id: "managed" }]);
    mocks.property.mockImplementation(async ({where}) => {
      expect(where).toMatchObject({
        id: "foreign-property", deletedAt: null,
        tenantId: role === "HOTEL" ? "own" : { in: ["managed"] },
        ...(role === "HOTEL" ? { hotelId: "hotel" } : {}),
      });
      return null;
    });
    const res = await GET(new Request("https://example.test/?tenantId=foreign"), { params: Promise.resolve({propertyId:"foreign-property"}) });
    expect(res.status).toBe(404);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses an unbound non-group hotel actor before querying the property", async () => {
    mocks.property.mockClear();
    mocks.transaction.mockClear();
    mocks.actor.mockResolvedValue({ platformRole: "HOTEL", tenantId: "own", hotelId: null, role: "CLERK" });
    const res = await GET(new Request("https://example.test/?tenantId=foreign"), { params: Promise.resolve({ propertyId: "central" }) });
    expect(res.status).toBe(404);
    expect(mocks.property).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

it("plans seven dated rows, consumes inbound supply once and switches budget periods", async () => {
  const start = new Date("2026-12-30");
  const product = { name: "Towels", unitOfMeasure: "piece", unitPrice: decimal(2), currency: "EGP" };
  const forecast = { tenantId: "own", hotelId: "hotel", productId: "towel", product, occupancyRate: 0.5, consumptionPerOccupiedRoom: 2 };
  const budget = { propertyId: "central", tenantId: "own", currency: "EGP", available: decimal(20) };
  const inflation = { propertyId: "central", tenantId: "own", asOfDay: new Date("2026-12-01"), annualRate: decimal(0), source: "test" };
  const shouldCost = { propertyId: "central", tenantId: "own", productId: "towel", unitCost: decimal(2), currency: "EGP", asOfDay: new Date("2026-12-01"), source: "test" };
  mocks.property.mockResolvedValue({ id: "central", tenantId: "own", hotelId: "hotel", name: "Central", roomCount: 10, revenueCurrency: null });
  mocks.transaction.mockResolvedValue([
    [{ ...forecast, id: "dec", year: 2026, monthNum: 12 }, { ...forecast, id: "jan", year: 2027, monthNum: 1 }],
    [{ propertyId: "central", tenantId: "own", productId: "towel", quantity: decimal(12) }],
    [{ propertyId: "central", tenantId: "own", productId: "towel", day: new Date("2026-12-31"), guests: 8, perGuest: decimal(2), product }],
    [{ ...budget, periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") },
     { ...budget, periodStart: new Date("2027-01-01"), periodEnd: new Date("2027-01-31") }],
    [{ id: "delivery", productId: "towel", quantity: 9, receivedQuantity: 3,
      order: { estimatedDelivery: new Date("2026-12-31"), deliveryDate: start, propertyId: "central", tenantId: "own" } }],
    [],
    [inflation],
    [shouldCost],
  ]);
  const plan = await propertyPlan({ tenantId: "own", platformRole: "HOTEL", hotelId: "hotel" }, "central", start);
  expect(plan?.rows.map(row => [row.date, row.quantity, row.decision])).toEqual([
    ["2026-12-30", "0", "fund"], ["2026-12-31", "8", "fund"], ["2027-01-01", "10", "fund"],
    ["2027-01-02", "10", "defer"], ["2027-01-03", "10", "defer"], ["2027-01-04", "10", "defer"],
    ["2027-01-05", "10", "defer"],
  ]);
});
