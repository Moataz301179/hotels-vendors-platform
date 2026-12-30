import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  requirePermission: vi.fn(),
  property: vi.fn(),
  productFindMany: vi.fn(),
  transaction: vi.fn(),
  audit: vi.fn(),
  forecastUpsert: vi.fn(),
  guestUpsert: vi.fn(),
  stockUpsert: vi.fn(),
  budgetUpsert: vi.fn(),
  forecastFindMany: vi.fn(),
  guestFindMany: vi.fn(),
  stockFindMany: vi.fn(),
  budgetFindMany: vi.fn(),
  fxFindFirst: vi.fn(),
  inflationFindFirst: vi.fn(),
  shouldCostFindMany: vi.fn(),
  propertyUpdate: vi.fn(),
  fxUpsert: vi.fn(),
  inflationUpsert: vi.fn(),
  shouldCostUpsert: vi.fn(),
  managed: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: mocks.actor }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    property: { findFirst: mocks.property },
    product: { findMany: mocks.productFindMany },
    consumptionForecast: { findMany: mocks.forecastFindMany },
    requirementGuestNorm: { findMany: mocks.guestFindMany },
    requirementOpeningStock: { findMany: mocks.stockFindMany },
    requirementBudgetBalance: { findMany: mocks.budgetFindMany },
    requirementFxRate: { findFirst: mocks.fxFindFirst },
    requirementInflationIndex: { findFirst: mocks.inflationFindFirst },
    requirementShouldCost: { findMany: mocks.shouldCostFindMany },
    $transaction: mocks.transaction,
  },
}));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: mocks.audit }));
vi.mock("@/lib/auth/rbac", () => ({
  PermissionDeniedError: class PermissionDeniedError extends Error {},
  requirePermission: mocks.requirePermission,
}));

import { PermissionDeniedError } from "@/lib/auth/rbac";
import { propertySenseContext, recordPropertySense, senseInputSchema, SenseError } from "@/lib/requirements/sense";
import { POST } from "@/app/api/v2/properties/[propertyId]/sense/route";

const property = { id: "prop-1", name: "Hurghada Resort", city: "Hurghada", hotelId: "hotel-1", tenantId: "tenant-1", roomCount: 100, revenueCurrency: null };
const hotelActor = { id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL", hotelId: "hotel-1" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requirePermission.mockResolvedValue(undefined);
  mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<unknown>) => run({
    property: { update: mocks.propertyUpdate },
    consumptionForecast: { upsert: mocks.forecastUpsert },
    requirementGuestNorm: { upsert: mocks.guestUpsert },
    requirementOpeningStock: { upsert: mocks.stockUpsert },
    requirementBudgetBalance: { upsert: mocks.budgetUpsert },
    requirementFxRate: { upsert: mocks.fxUpsert },
    requirementInflationIndex: { upsert: mocks.inflationUpsert },
    requirementShouldCost: { upsert: mocks.shouldCostUpsert },
  }));
  mocks.productFindMany.mockResolvedValue([{ id: "p1", currency: "EGP" }, { id: "p2", currency: "EGP" }]);
});

describe("sense input contract", () => {
  const base = { month: "2026-12", basis: "ROOMS" as const, items: [{ productId: "p1", norm: 2 }] };

  it("requires a driver that matches the chosen basis and keeps occupancy a share", () => {
    expect(senseInputSchema.safeParse(base).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 1.2 }).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.65 }).success).toBe(true);
    expect(senseInputSchema.safeParse({ ...base, basis: "GUESTS" }).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, basis: "GUESTS", guestsPerDay: 240 }).success).toBe(true);
  });

  it("keeps the seasonal factor in a sane range and defaults to an ordinary month", () => {
    const parsed = senseInputSchema.parse({ ...base, occupancyRate: 0.5 });
    expect(parsed.seasonalityFactor).toBeUndefined();
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, seasonalityFactor: 0 }).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, seasonalityFactor: 11 }).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, seasonalityFactor: 1.2 }).success).toBe(true);
  });

  it("normalises currency codes and refuses a same-currency exchange rate", () => {
    const parsed = senseInputSchema.parse({ ...base, occupancyRate: 0.5, revenueCurrency: "usd", fxRate: { fromCurrency: "usd", toCurrency: "egp", rate: 48.5 } });
    expect(parsed.revenueCurrency).toBe("USD");
    expect(parsed.fxRate).toMatchObject({ fromCurrency: "USD", toCurrency: "EGP", rate: 48.5 });
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, fxRate: { fromCurrency: "EGP", toCurrency: "egp", rate: 1 } }).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, fxRate: { fromCurrency: "USD", toCurrency: "EGP", rate: 0 } }).success).toBe(false);
  });

  it("rejects duplicate products, a reversed budget period and a malformed month", () => {
    const duplicate = { ...base, occupancyRate: 0.5, items: [{ productId: "p1", norm: 2 }, { productId: "p1", norm: 1 }] };
    expect(senseInputSchema.safeParse(duplicate).success).toBe(false);
    const reversed = { ...base, occupancyRate: 0.5, budget: { currency: "EGP", available: 1000, periodStart: "2026-12-31", periodEnd: "2026-12-01" } };
    expect(senseInputSchema.safeParse(reversed).success).toBe(false);
    expect(senseInputSchema.safeParse({ ...base, occupancyRate: 0.5, month: "2026-13" }).success).toBe(false);
  });

  it("normalises a lower-case currency code", () => {
    const parsed = senseInputSchema.parse({ ...base, occupancyRate: 0.5, budget: { currency: "egp", available: 1000, periodStart: "2026-12-01", periodEnd: "2026-12-31" } });
    expect(parsed.budget?.currency).toBe("EGP");
  });
});

describe("recording the property's inputs", () => {
  it("writes occupancy forecasts, opening stock and budget scoped to the resolved property", async () => {
    mocks.property.mockResolvedValue(property);
    const now = new Date("2026-12-27T10:00:00.000Z");
    const input = senseInputSchema.parse({
      month: "2026-12", basis: "ROOMS", occupancyRate: 0.5, seasonalityFactor: 1.25,
      items: [{ productId: "p1", norm: 2, openingStock: 12 }, { productId: "p2", norm: 0.5 }],
      budget: { currency: "egp", available: 5000, periodStart: "2026-12-01", periodEnd: "2026-12-31" },
    });

    const result = await recordPropertySense(hotelActor, "prop-1", input, now);

    expect(result.recorded).toEqual({ forecasts: 2, guestNorms: 0, openingStock: 1, budget: 1, fxRate: 0, inflation: 0, shouldCost: 0 });
    expect(mocks.property.mock.calls[0][0].where).toMatchObject({ id: "prop-1", deletedAt: null, tenantId: "tenant-1" });

    const first = mocks.forecastUpsert.mock.calls[0][0];
    expect(first.where.tenantId_hotelId_productId_month).toEqual({ tenantId: "tenant-1", hotelId: "hotel-1", productId: "p1", month: "2026-12" });
    expect(first.create).toMatchObject({
      tenantId: "tenant-1", hotelId: "hotel-1", productId: "p1", month: "2026-12",
      year: 2026, monthNum: 12, occupancyRate: 0.5, seasonalityFactor: 1.25,
      avgDailyConsumption: 125, totalConsumption: 3875, monthlyForecast: 3875,
      consumptionPerOccupiedRoom: 2,
    });
    expect(first.create.notes).toContain("50.0% of 100 rooms");
    expect(first.create.notes).toContain("season factor 1.25");

    expect(mocks.stockUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.stockUpsert.mock.calls[0][0].create).toMatchObject({
      tenantId: "tenant-1", propertyId: "prop-1", productId: "p1", day: new Date("2026-12-27"), quantity: new Prisma.Decimal(12),
    });

    expect(mocks.budgetUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_asOfDay_periodStart_currency: {
        tenantId: "tenant-1", propertyId: "prop-1", asOfDay: new Date("2026-12-27"),
        periodStart: new Date("2026-12-01"), currency: "EGP",
      } },
      create: { periodEnd: new Date("2026-12-31"), available: new Prisma.Decimal(5000) },
    });

    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "HOTEL", entityId: "hotel-1", actionType: "UPDATED",
      tenantId: "tenant-1", actorId: "user-1", actorRole: "HOTEL",
      changes: expect.objectContaining({ kind: "REQUIREMENT_SENSE", propertyId: "prop-1", month: "2026-12", basis: "ROOMS" }),
    }), expect.anything());
    expect(mocks.guestUpsert).not.toHaveBeenCalled();
  });

  it("writes dated guest norms for the seven-day plan window under the guest basis", async () => {
    mocks.property.mockResolvedValue(property);
    const now = new Date("2026-12-27T10:00:00.000Z");
    const input = senseInputSchema.parse({
      month: "2026-12", basis: "GUESTS", guestsPerDay: 40,
      items: [{ productId: "p1", norm: 0.25, openingStock: 4 }],
    });

    const result = await recordPropertySense(hotelActor, "prop-1", input, now);

    expect(result.recorded).toEqual({ forecasts: 0, guestNorms: 7, openingStock: 1, budget: 0, fxRate: 0, inflation: 0, shouldCost: 0 });
    expect(mocks.forecastUpsert).not.toHaveBeenCalled();
    expect(mocks.guestUpsert).toHaveBeenCalledTimes(7);
    const days = mocks.guestUpsert.mock.calls.map((call) => call[0].create.day.toISOString().slice(0, 10));
    expect(days).toEqual(["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(mocks.guestUpsert.mock.calls[0][0].create).toMatchObject({
      tenantId: "tenant-1", propertyId: "prop-1", productId: "p1", guests: 40, perGuest: new Prisma.Decimal(0.25),
    });
  });

  it("records revenue currency, exchange rate, inflation index and should-cost baseline in the same transaction", async () => {
    mocks.property.mockResolvedValue(property);
    const now = new Date("2026-12-27T10:00:00.000Z");
    const input = senseInputSchema.parse({
      month: "2026-12", basis: "GUESTS", guestsPerDay: 40,
      items: [{ productId: "p1", norm: 0.25, shouldCost: 1.75 }],
      revenueCurrency: "usd",
      fxRate: { fromCurrency: "usd", toCurrency: "egp", rate: 48.5, source: "CBE" },
      inflation: { annualRate: 0.143, source: "CAPMAS" },
    });

    const result = await recordPropertySense(hotelActor, "prop-1", input, now);

    expect(result.recorded).toMatchObject({ fxRate: 1, inflation: 1, shouldCost: 1 });
    expect(mocks.propertyUpdate).toHaveBeenCalledWith({ where: { id: "prop-1" }, data: { revenueCurrency: "USD" } });
    expect(mocks.fxUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_fromCurrency_toCurrency_asOfDay: { tenantId: "tenant-1", propertyId: "prop-1", fromCurrency: "USD", toCurrency: "EGP", asOfDay: new Date("2026-12-27") } },
      create: { rate: new Prisma.Decimal(48.5), source: "CBE" },
    });
    expect(mocks.inflationUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_asOfDay: { tenantId: "tenant-1", propertyId: "prop-1", asOfDay: new Date("2026-12-27") } },
      create: { annualRate: new Prisma.Decimal(0.143), source: "CAPMAS" },
    });
    expect(mocks.shouldCostUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_productId_asOfDay: { tenantId: "tenant-1", propertyId: "prop-1", productId: "p1", asOfDay: new Date("2026-12-27") } },
      create: { unitCost: new Prisma.Decimal(1.75), currency: "EGP" },
    });
  });

  it("refuses the room basis when the property has no recorded room count", async () => {
    mocks.property.mockResolvedValue({ ...property, roomCount: null });
    const input = senseInputSchema.parse({ month: "2026-12", basis: "ROOMS", occupancyRate: 0.5, items: [{ productId: "p1", norm: 2 }] });
    await expect(recordPropertySense(hotelActor, "prop-1", input)).rejects.toMatchObject({ code: "ROOM_COUNT_REQUIRED", status: 409 });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses unknown or inactive products before writing anything", async () => {
    mocks.property.mockResolvedValue(property);
    mocks.productFindMany.mockResolvedValue([{ id: "p1" }]);
    const input = senseInputSchema.parse({ month: "2026-12", basis: "ROOMS", occupancyRate: 0.5, items: [{ productId: "p2", norm: 2 }] });
    await expect(recordPropertySense(hotelActor, "prop-1", input)).rejects.toBeInstanceOf(SenseError);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});

describe("sense context for the screen", () => {
  it("prefills existing forecasts, guest norms, stock and budget inside the property scope", async () => {
    mocks.property.mockResolvedValue(property);
    mocks.forecastFindMany.mockResolvedValue([{ productId: "p1", month: "2026-12", occupancyRate: 0.6, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1.25 }]);
    mocks.guestFindMany.mockResolvedValue([]);
    mocks.stockFindMany.mockResolvedValue([{ productId: "p1", quantity: new Prisma.Decimal(15) }]);
    mocks.budgetFindMany.mockResolvedValue([{ currency: "EGP", available: new Prisma.Decimal(25000), periodStart: new Date("2026-12-01"), periodEnd: new Date("2026-12-31") }]);
    mocks.productFindMany.mockResolvedValue([{ id: "p1", name: "Bath towel", sku: "TOW-01", unitOfMeasure: "piece", currency: "EGP" }]);
    mocks.fxFindFirst.mockResolvedValue({ fromCurrency: "USD", toCurrency: "EGP", rate: new Prisma.Decimal(48.5), asOfDay: new Date("2026-12-27"), source: "CBE" });
    mocks.inflationFindFirst.mockResolvedValue({ annualRate: new Prisma.Decimal(0.143), asOfDay: new Date("2026-12-01"), source: "CAPMAS" });
    mocks.shouldCostFindMany.mockResolvedValue([{ productId: "p1", unitCost: new Prisma.Decimal(1.75), asOfDay: new Date("2026-12-01") }]);
    mocks.property.mockResolvedValue({ ...property, revenueCurrency: "USD" });

    const context = await propertySenseContext(hotelActor, "prop-1", new Date("2026-12-27T10:00:00.000Z"));

    expect(context).toMatchObject({
      propertyId: "prop-1", propertyName: "Hurghada Resort", roomCount: 100,
      today: "2026-12-27", month: "2026-12", basis: "ROOMS", occupancyPercent: "60", seasonalityFactor: "1.25",
      revenueCurrency: "USD",
      fxRate: { fromCurrency: "USD", toCurrency: "EGP", rate: "48.5", asOfDay: "2026-12-27", source: "CBE" },
      inflation: { annualRatePercent: "14.3", asOfDay: "2026-12-01", source: "CAPMAS" },
    });
    expect(context?.items).toEqual([{ productId: "p1", norm: "2", openingStock: "15", shouldCost: "1.75" }]);
    expect(context?.budget).toEqual({ currency: "EGP", available: "25000", periodStart: "2026-12-01", periodEnd: "2026-12-31" });
    expect(mocks.forecastFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", hotelId: "hotel-1" });
    expect(mocks.stockFindMany.mock.calls[0][0].where).toMatchObject({ propertyId: "prop-1", tenantId: "tenant-1" });
  });

  it("returns null for a property outside the actor's tenant", async () => {
    mocks.property.mockResolvedValue(null);
    await expect(propertySenseContext(hotelActor, "foreign-property")).resolves.toBeNull();
    expect(mocks.forecastFindMany).not.toHaveBeenCalled();
  });

  it("denies an unbound non-group hotel actor without reading the property or its inputs", async () => {
    const unbound = { ...hotelActor, hotelId: null, role: "CLERK" };
    await expect(propertySenseContext(unbound, "prop-1", new Date("2026-12-27T10:00:00.000Z"))).resolves.toBeNull();
    expect(mocks.property).not.toHaveBeenCalled();
    expect(mocks.forecastFindMany).not.toHaveBeenCalled();
    expect(mocks.stockFindMany).not.toHaveBeenCalled();
  });

  it("queries the property with both the actor's tenant and bound hotel", async () => {
    mocks.property.mockResolvedValue(property);
    mocks.forecastFindMany.mockResolvedValue([]);
    mocks.guestFindMany.mockResolvedValue([]);
    mocks.stockFindMany.mockResolvedValue([]);
    mocks.budgetFindMany.mockResolvedValue([]);
    mocks.productFindMany.mockResolvedValue([]);
    mocks.fxFindFirst.mockResolvedValue(null);
    mocks.inflationFindFirst.mockResolvedValue(null);
    mocks.shouldCostFindMany.mockResolvedValue([]);
    await propertySenseContext(hotelActor, "prop-1", new Date("2026-12-27T10:00:00.000Z"));
    expect(mocks.property.mock.calls[0][0].where).toMatchObject({ id: "prop-1", tenantId: "tenant-1", hotelId: "hotel-1", deletedAt: null });
  });
});

describe("POST /api/v2/properties/[propertyId]/sense", () => {
  const body = { month: "2026-12", basis: "ROOMS", occupancyRate: 0.5, items: [{ productId: "p1", norm: 2 }] };
  const request = (payload: unknown) => new Request("https://example.test/api/v2/properties/prop-1/sense?tenantId=foreign", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const context = (propertyId = "prop-1") => ({ params: Promise.resolve({ propertyId }) });

  it("rejects an unauthenticated caller", async () => {
    mocks.actor.mockResolvedValue(null);
    const response = await POST(request(body), context());
    expect(response.status).toBe(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a role outside HOTEL and ADMIN before touching the data", async () => {
    mocks.actor.mockResolvedValue({ ...hotelActor, platformRole: "SUPPLIER" });
    const response = await POST(request(body), context());
    expect(response.status).toBe(403);
    expect(mocks.requirePermission).not.toHaveBeenCalled();
  });

  it("rejects a caller whose role lacks order:create", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.requirePermission.mockRejectedValue(new PermissionDeniedError("Missing permission: order:create"));
    const response = await POST(request(body), context());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "ORDER_CREATE_PERMISSION_REQUIRED" });
  });

  it("returns the validation issue instead of writing a malformed payload", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    const response = await POST(request({ ...body, occupancyRate: 5 }), context());
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("INVALID_SENSE_INPUT");
    expect(mocks.property).not.toHaveBeenCalled();
  });

  it("refuses another tenant's property and never reads the query string tenant", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(null);
    const response = await POST(request(body), context("foreign-property"));
    expect(response.status).toBe(404);
    expect(mocks.property.mock.calls[0][0].where).toMatchObject({ id: "foreign-property", tenantId: "tenant-1", deletedAt: null });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("refuses an unbound non-group hotel actor before reading the property or writing inputs", async () => {
    mocks.actor.mockResolvedValue({ ...hotelActor, hotelId: null, role: "CLERK" });
    const response = await POST(request(body), context());
    expect(response.status).toBe(404);
    expect(mocks.property).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("records the inputs and returns what was written", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    const response = await POST(request(body), context());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ propertyId: "prop-1", month: "2026-12", basis: "ROOMS", recorded: { forecasts: 1 } });
    expect(mocks.requirePermission).toHaveBeenCalledWith({ userId: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" }, "order:create");
  });
});
