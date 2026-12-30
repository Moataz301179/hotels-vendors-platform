import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { assertIntegrationTarget } from "../../scripts/neon-recovery-acceptance.mjs";

if (process.env.HV_RUN_DB_INTEGRATION !== "1") throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Refusing to run database integration tests without DATABASE_URL.");
assertIntegrationTarget(databaseUrl);

import { prisma } from "@/lib/prisma";
import { propertyPlan } from "@/lib/requirements/plan";
import { groupPlan } from "@/lib/requirements/group";

const run = randomUUID().replaceAll("-", "").slice(0, 12);
const now = new Date("2026-12-30T00:00:00.000Z");
let tenantId = "";
let propertyId = "";

describe("batched group plan against the isolated database", () => {
  beforeAll(async () => {
    const tenant = await prisma.tenant.create({ data: { name: `Group plan ${run}`, slug: `gp-${run}`, type: "HOTEL_GROUP", status: "ACTIVE" } });
    tenantId = tenant.id;
    const hotel = await prisma.hotel.create({ data: { tenantId, name: "Plan Hotel", taxId: `GP-H-${run}`, commercialReg: "CR-GP", city: "Cairo", governorate: "Cairo", status: "ACTIVE" } });
    const property = await prisma.property.create({ data: { tenantId, hotelId: hotel.id, name: "Plan Property", address: "Cairo", city: "Cairo", governorate: "Cairo", roomCount: 10 } });
    propertyId = property.id;
    const supplier = await prisma.supplier.create({ data: { tenantId, name: "Plan Supplier", taxId: `GP-S-${run}`, commercialReg: "CR-GPS", email: `gp-supplier-${run}@example.test`, city: "Cairo", governorate: "Cairo", status: "ACTIVE", isVerified: true } });
    const product = await prisma.product.create({ data: { tenantId, supplierId: supplier.id, sku: `GP-${run}`, name: "Towels", category: "CONSUMABLES", subcategory: "Bed Linens", unitOfMeasure: "piece", unitPrice: 2, currency: "EGP", shelfLifeDays: null, leadTimeDays: 0, minOrderQty: 1, status: "ACTIVE" } });
    const forecast = { tenantId, hotelId: hotel.id, productId: product.id, occupancyRate: 0.5, avgDailyConsumption: 0, totalConsumption: 0, monthlyForecast: 0, consumptionPerRoom: 0, consumptionPerOccupiedRoom: 2, seasonalityFactor: 1 };
    await prisma.consumptionForecast.createMany({ data: [
      { ...forecast, month: "2026-12", year: 2026, monthNum: 12 },
      { ...forecast, month: "2027-01", year: 2027, monthNum: 1 },
    ] });
    await prisma.requirementOpeningStock.create({ data: { tenantId, propertyId, productId: product.id, day: new Date("2026-12-30T00:00:00.000Z"), quantity: 12 } });
    await prisma.requirementGuestNorm.create({ data: { tenantId, propertyId, productId: product.id, day: new Date("2026-12-31T00:00:00.000Z"), guests: 8, perGuest: 2 } });
    await prisma.requirementBudgetBalance.createMany({ data: [
      { tenantId, propertyId, asOfDay: new Date("2026-12-30T00:00:00.000Z"), periodStart: new Date("2026-12-01T00:00:00.000Z"), periodEnd: new Date("2026-12-31T00:00:00.000Z"), currency: "EGP", available: 20 },
      { tenantId, propertyId, asOfDay: new Date("2026-12-30T00:00:00.000Z"), periodStart: new Date("2027-01-01T00:00:00.000Z"), periodEnd: new Date("2027-01-31T00:00:00.000Z"), currency: "EGP", available: 20 },
    ] });
    await prisma.requirementInflationIndex.create({ data: { tenantId, propertyId, asOfDay: new Date("2026-12-01T00:00:00.000Z"), annualRate: 0, source: "test" } });
    await prisma.requirementShouldCost.create({ data: { tenantId, propertyId, productId: product.id, asOfDay: new Date("2026-12-01T00:00:00.000Z"), unitCost: 2, currency: "EGP", source: "test" } });
    const role = await prisma.role.create({ data: { tenantId, name: `GP role ${run}`, isGlobal: false } });
    const user = await prisma.user.create({ data: { tenantId, roleId: role.id, email: `gp-user-${run}@example.test`, name: "Plan Owner", role: "OWNER", platformRole: "HOTEL", hotelId: hotel.id } });
    const order = await prisma.order.create({
      data: {
        orderNumber: `GP-PO-${run}`, status: "CONFIRMED", tenantId, hotelId: hotel.id, propertyId, supplierId: supplier.id, requesterId: user.id, currency: "EGP",
        subtotal: 18, vatAmount: 0, total: 18, shippingCost: 0, paymentGuaranteed: true, estimatedDelivery: new Date("2026-12-31T00:00:00.000Z"),
      },
    });
    await prisma.orderItem.create({ data: { orderId: order.id, productId: product.id, quantity: 9, receivedQuantity: 3, unitPrice: 2 } });
    expect(order.id).toBeTruthy();
  }, 60_000);

  afterAll(async () => {
    if (tenantId) await prisma.tenant.delete({ where: { id: tenantId } }).catch(() => undefined);
    await prisma.$disconnect();
  }, 60_000);

  it("computes a property plan from the batched real-DB queries and rolls up one group transaction", async () => {
    const actor = { tenantId, platformRole: "HOTEL", role: "OWNER", hotelId: null };
    const unboundStaff = { ...actor, role: "CLERK" };
    expect(await propertyPlan(unboundStaff, propertyId, now)).toBeNull();
    expect((await groupPlan(unboundStaff, now)).properties).toEqual([]);
    const plan = await propertyPlan(actor, propertyId, now);
    expect(plan?.rows.map((row) => [row.date, row.quantity, row.decision])).toEqual([
      ["2026-12-30", "0", "fund"],
      ["2026-12-31", "8", "fund"],
      ["2027-01-01", "10", "fund"],
      ["2027-01-02", "10", "defer"],
      ["2027-01-03", "10", "defer"],
      ["2027-01-04", "10", "defer"],
      ["2027-01-05", "10", "defer"],
    ]);
    const group = await groupPlan(actor, now);
    expect(group.properties.map((property) => [property.property, property.rows, property.fund, property.defer, property.flag])).toEqual([
      ["Plan Property", 7, 3, 4, 0],
    ]);
    expect(group.properties[0].spendByCurrency).toEqual({ EGP: "36.00" });
  }, 60_000);
});
