import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { assertIntegrationTarget } from "../../scripts/neon-recovery-acceptance.mjs";

if (process.env.HV_RUN_DB_INTEGRATION !== "1") throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Refusing to run database integration tests without DATABASE_URL.");
assertIntegrationTarget(databaseUrl);

import { prisma } from "@/lib/prisma";
import { loadSolverDashboard } from "@/lib/solver-dashboard/load";
import { buildPropertyViews, countDecisions } from "@/lib/solver-dashboard/model";

const run = randomUUID().replaceAll("-", "").slice(0, 12);
const now = new Date("2026-12-30T00:00:00.000Z");
let tenantA = "";
let tenantB = "";
let propertyA = "";

async function seedTenant(label: string, stock: number) {
  const tenant = await prisma.tenant.create({ data: { name: `Solver dash ${label} ${run}`, slug: `sd-${label}-${run}`, type: "HOTEL_GROUP", status: "ACTIVE" } });
  const hotel = await prisma.hotel.create({ data: { tenantId: tenant.id, name: `Solver Hotel ${label}`, taxId: `SD-${label}-${run}`, commercialReg: "CR-SD", city: "Cairo", governorate: "Cairo", status: "ACTIVE" } });
  const property = await prisma.property.create({ data: { tenantId: tenant.id, hotelId: hotel.id, name: `Solver Property ${label}`, address: "Cairo", city: "Cairo", governorate: "Cairo", roomCount: 10 } });
  const supplier = await prisma.supplier.create({ data: { tenantId: tenant.id, name: `Solver Supplier ${label}`, taxId: `SD-S-${label}-${run}`, commercialReg: "CR-SDS", email: `sd-supplier-${label}-${run}@example.test`, city: "Cairo", governorate: "Cairo", status: "ACTIVE", isVerified: true } });
  const product = await prisma.product.create({ data: { tenantId: tenant.id, supplierId: supplier.id, sku: `SD-${label}-${run}`, name: `Solver Towels ${label}`, category: "CONSUMABLES", subcategory: "Bed Linens", unitOfMeasure: "piece", unitPrice: 2, currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, minOrderQty: 1, status: "ACTIVE" } });
  const forecast = { tenantId: tenant.id, hotelId: hotel.id, productId: product.id, occupancyRate: 0.5, avgDailyConsumption: 0, totalConsumption: 0, monthlyForecast: 0, consumptionPerRoom: 0, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 };
  await prisma.consumptionForecast.createMany({ data: [
    { ...forecast, month: "2026-12", year: 2026, monthNum: 12 },
    { ...forecast, month: "2027-01", year: 2027, monthNum: 1 },
  ] });
  await prisma.requirementOpeningStock.create({ data: { tenantId: tenant.id, propertyId: property.id, productId: product.id, day: new Date("2026-12-30T00:00:00.000Z"), quantity: stock } });
  await prisma.requirementGuestNorm.create({ data: { tenantId: tenant.id, propertyId: property.id, productId: product.id, day: new Date("2026-12-31T00:00:00.000Z"), guests: 8, perGuest: 2 } });
  await prisma.requirementBudgetBalance.createMany({ data: [
    { tenantId: tenant.id, propertyId: property.id, asOfDay: new Date("2026-12-30T00:00:00.000Z"), periodStart: new Date("2026-12-01T00:00:00.000Z"), periodEnd: new Date("2026-12-31T00:00:00.000Z"), currency: "EGP", available: 100 },
    { tenantId: tenant.id, propertyId: property.id, asOfDay: new Date("2026-12-30T00:00:00.000Z"), periodStart: new Date("2027-01-01T00:00:00.000Z"), periodEnd: new Date("2027-01-31T00:00:00.000Z"), currency: "EGP", available: 100 },
  ] });
  await prisma.requirementInflationIndex.create({ data: { tenantId: tenant.id, propertyId: property.id, asOfDay: new Date("2026-12-01T00:00:00.000Z"), annualRate: 0, source: "test" } });
  await prisma.requirementShouldCost.create({ data: { tenantId: tenant.id, propertyId: property.id, productId: product.id, asOfDay: new Date("2026-12-01T00:00:00.000Z"), unitCost: 2, currency: "EGP", source: "test" } });
  return { tenantId: tenant.id, propertyId: property.id };
}

describe("solver dashboard loader against the isolated database", () => {
  beforeAll(async () => {
    const a = await seedTenant("a", 12);
    const b = await seedTenant("b", 0);
    tenantA = a.tenantId;
    propertyA = a.propertyId;
    tenantB = b.tenantId;
  }, 60_000);

  afterAll(async () => {
    if (tenantA) await prisma.tenant.delete({ where: { id: tenantA } }).catch(() => undefined);
    if (tenantB) await prisma.tenant.delete({ where: { id: tenantB } }).catch(() => undefined);
    await prisma.$disconnect();
  }, 60_000);

  it("loads only the actor's tenant property and computes real requirement lines with fund/defer/flag", async () => {
    // An unbound OWNER is the explicitly authorised multi-property role.
    const actor = { tenantId: tenantA, platformRole: "HOTEL", hotelId: null, role: "OWNER" };
    const data = await loadSolverDashboard(actor, now);
    expect(data.scope).toEqual({ platformRole: "HOTEL", tenantId: tenantA, hotelId: null, scope: "hotel" });
    expect(data.properties.map((plan) => plan.propertyId)).toEqual([propertyA]);
    const views = buildPropertyViews(data.properties);
    const counts = countDecisions(views);
    expect(counts.total).toBeGreaterThan(0);
    expect(counts.total).toBe(counts.covered + counts.deferred + counts.flagged);
    const first = views[0].lines[0];
    expect(first.date).toBeTruthy();
    expect(first.orderBy).toBeTruthy();
    expect(first.decision).toMatch(/^(fund|defer|flag)$/);
    expect(first.evidence.length).toBeGreaterThan(0);
    // The other tenant's property never appears in this actor's dashboard.
    expect(data.properties.some((plan) => plan.propertyId !== propertyA)).toBe(false);
  }, 60_000);

  it("gives a role outside HOTEL/ADMIN no property scope", async () => {
    const supplier = await loadSolverDashboard({ tenantId: tenantA, platformRole: "SUPPLIER", hotelId: null }, now);
    expect(supplier.properties).toEqual([]);
    const factor = await loadSolverDashboard({ tenantId: tenantA, platformRole: "FACTORING", hotelId: null }, now);
    expect(factor.properties).toEqual([]);
  }, 60_000);

  it("gives a hotel role without a property binding no tenant-wide property scope", async () => {
    for (const role of ["GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK", null]) {
      const data = await loadSolverDashboard({ tenantId: tenantA, platformRole: "HOTEL", hotelId: null, role }, now);
      expect(data.properties, String(role)).toEqual([]);
    }
  }, 60_000);
});
