import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { assertIntegrationTarget } from "../../scripts/neon-recovery-acceptance.mjs";

if (process.env.HV_RUN_DB_INTEGRATION !== "1") throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Refusing to run database integration tests without DATABASE_URL.");
assertIntegrationTarget(databaseUrl);

import { prisma } from "@/lib/prisma";
import { buildSolverBriefs } from "@/lib/procurement/solver-surface";
import { resolveSolverBriefScope } from "@/lib/procurement/solver/scope";

/**
 * P1 regression: same-tenant, two-property isolation of the Solver briefs.
 *
 * Two properties (Hotel A and Hotel B) exist under the same tenant with
 * distinguishable orders, wastage journal entries, funder assignments and
 * unpriced products. A separate tenant C carries its own records to prove
 * cross-tenant isolation is intact.
 */

const run = randomUUID().replaceAll("-", "").slice(0, 12);
let tenantA = "";
let tenantB = "";
let hotelA1 = "";
let hotelA2 = "";
let cleanupDone = false;

type Seeded = {
  hotelId: string;
  propertyId: string;
  orderId: string;
  orderNumber: string;
  wastageDescription: string;
  factoringCompanyId: string;
};

async function seedTenant(label: string) {
  const tenant = await prisma.tenant.create({
    data: { name: `Solver scope ${label} ${run}`, slug: `ss-${label}-${run}`, type: "HOTEL_GROUP", status: "ACTIVE" },
  });
  return tenant.id;
}

async function seedProperty(tenantId: string, label: string, opts: { unpricedOnThisProperty: boolean }): Promise<Seeded> {
  const hotel = await prisma.hotel.create({
    data: {
      tenantId,
      name: `Hotel ${label} ${run}`,
      taxId: `SS-H-${label}-${run}`,
      commercialReg: `CR-SS-${label}`,
      city: "Cairo",
      governorate: "Cairo",
      status: "ACTIVE",
    },
  });
  const property = await prisma.property.create({
    data: { tenantId, hotelId: hotel.id, name: `Property ${label} ${run}`, address: "Cairo", city: "Cairo", governorate: "Cairo", roomCount: 40 },
  });
  const supplier = await prisma.supplier.create({
    data: {
      tenantId,
      name: `Supplier ${label} ${run}`,
      taxId: `SS-S-${label}-${run}`,
      commercialReg: `CR-SS-S-${label}`,
      email: `ss-supplier-${label}-${run}@example.test`,
      city: "Cairo",
      governorate: "Cairo",
      status: "ACTIVE",
      isVerified: true,
    },
  });
  const role = await prisma.role.create({ data: { tenantId, name: `SS role ${label} ${run}`, isGlobal: false } });
  const user = await prisma.user.create({
    data: { tenantId, roleId: role.id, email: `ss-user-${label}-${run}@example.test`, name: `Scope User ${label}`, role: "OWNER", platformRole: "HOTEL", hotelId: hotel.id },
  });
  const pricedProduct = await prisma.product.create({
    data: {
      tenantId, supplierId: supplier.id, sku: `SS-P-${label}-${run}`, name: `Priced item ${label}`, category: "CONSUMABLES",
      subcategory: "Bed Linens", unitOfMeasure: "piece", unitPrice: 2, currency: "EGP", leadTimeDays: 0, minOrderQty: 1,
      status: "ACTIVE", source: "MANUAL",
    },
  });
  if (opts.unpricedOnThisProperty) {
    const unpriced = await prisma.product.create({
      data: {
        tenantId, supplierId: supplier.id, sku: `SS-U-${label}-${run}`, name: `Unpriced item ${label}`, category: "CONSUMABLES",
        subcategory: "Bed Linens", unitOfMeasure: "piece", unitPrice: null, currency: "EGP", leadTimeDays: 0, minOrderQty: 1,
        status: "ACTIVE", source: "MANUAL",
      },
    });
    // The unpriced product belongs to this property's order demand only.
    const unpricedOrder = await prisma.order.create({
      data: {
        orderNumber: `SS-ORD-U-${label}-${run}`, status: "DRAFT", tenantId, hotelId: hotel.id, propertyId: property.id,
        supplierId: supplier.id, requesterId: user.id, currency: "EGP", subtotal: 0, vatAmount: 0, total: 0, shippingCost: 0,
        paymentGuaranteed: false,
      },
    });
    await prisma.orderItem.create({ data: { orderId: unpricedOrder.id, productId: unpriced.id, quantity: 1, unitPrice: null } });
  }

  const orderNumber = `SS-ORD-${label}-${run}`;
  const order = await prisma.order.create({
    data: {
      orderNumber, status: "APPROVED", tenantId, hotelId: hotel.id, propertyId: property.id,
      supplierId: supplier.id, requesterId: user.id, currency: "EGP", subtotal: 10, vatAmount: 0, total: 10, shippingCost: 0,
      paymentGuaranteed: true,
    },
  });
  await prisma.orderItem.create({ data: { orderId: order.id, productId: pricedProduct.id, quantity: 5, unitPrice: 2 } });

  const wastageDescription = `Wastage EXPIRED ${label} · 2 units · HOUSEKEEPING`;
  await prisma.journalEntry.create({
    data: {
      entryNumber: `SS-JE-${label}-${run}`, date: new Date("2026-12-29T00:00:00.000Z"), sourceType: "WASTAGE",
      sourceId: `waste-${label}-${run}`, description: wastageDescription, lines: JSON.stringify([]), status: "POSTED",
      hotelId: hotel.id, tenantId, totalDebit: 0, totalCredit: 0,
    },
  });

  const factoringCompany = await prisma.factoringCompany.create({
    data: { tenantId, name: `Funder ${label} ${run}`, taxId: `SS-F-${label}-${run}`, status: "ACTIVE" },
  });
  await prisma.orderFunderAssignment.create({
    data: { orderId: order.id, tenantId, factoringCompanyId: factoringCompany.id, selectedById: user.id, status: "PENDING" },
  });

  return {
    hotelId: hotel.id,
    propertyId: property.id,
    orderId: order.id,
    orderNumber,
    wastageDescription,
    factoringCompanyId: factoringCompany.id,
  };
}

async function cleanupTenant(tenantId: string) {
  if (!tenantId) return;
  const tenantWhere = { tenantId };
  await prisma.orderFunderAssignment.deleteMany({ where: { tenantId } }).catch(() => undefined);
  await prisma.factoringCompany.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.journalEntry.deleteMany({ where: tenantWhere }).catch(() => undefined);
  const orders = await prisma.order.findMany({ where: tenantWhere, select: { id: true } }).catch(() => []);
  if (orders.length) {
    await prisma.orderItem.deleteMany({ where: { orderId: { in: orders.map((o) => o.id) } } }).catch(() => undefined);
  }
  await prisma.order.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.product.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.supplier.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.property.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.user.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.role.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.hotel.deleteMany({ where: tenantWhere }).catch(() => undefined);
  await prisma.tenant.delete({ where: { id: tenantId } }).catch(() => undefined);
}

describe("Solver brief property isolation (same tenant, two properties)", () => {
  let a1: Seeded;
  let a2: Seeded;
  let b1: Seeded;

  beforeAll(async () => {
    tenantA = await seedTenant("a");
    tenantB = await seedTenant("b");
    a1 = await seedProperty(tenantA, "A1", { unpricedOnThisProperty: false });
    a2 = await seedProperty(tenantA, "A2", { unpricedOnThisProperty: true });
    b1 = await seedProperty(tenantB, "B1", { unpricedOnThisProperty: true });
    hotelA1 = a1.hotelId;
    hotelA2 = a2.hotelId;
  }, 120_000);

  afterAll(async () => {
    await cleanupTenant(tenantA);
    await cleanupTenant(tenantB);
    cleanupDone = true;
    await prisma.$disconnect();
  }, 120_000);

  it("seeded two distinct properties under the same tenant and a second tenant", () => {
    expect(hotelA1).not.toBe(hotelA2);
    expect(tenantA).not.toBe(tenantB);
    expect(cleanupDone).toBe(false);
  });

  it("returns only Property A records to a hotel actor bound to Property A", async () => {
    const result = await buildSolverBriefs({ tenantId: tenantA, hotelId: hotelA1 });
    expect(result.hotelId).toBe(hotelA1);
    expect(result.scope).toBe("PROPERTY");
    const text = JSON.stringify(result);
    expect(text).toContain(a1.orderNumber);
    expect(text).toContain(a1.wastageDescription);
    expect(text).not.toContain(a2.orderNumber);
    expect(text).not.toContain(a2.wastageDescription);
    expect(text).not.toContain(b1.orderNumber);
    expect(text).not.toContain(b1.wastageDescription);
    // Property A has no unpriced product on its own orders: Property B's unpriced product must not appear in A's count.
    expect(result.unavailableReasons.some((reason) => /missing a unit price/i.test(reason))).toBe(false);
    // Exactly one order brief and one funder-assignment brief for Property A.
    const orderBriefs = result.briefs.filter((brief) => brief.orderStatus === "APPROVED");
    const assignmentBriefs = result.briefs.filter((brief) => brief.orderStatus === "AWAITING_FUNDER_DECISION");
    expect(orderBriefs.map((brief) => brief.orderReference)).toEqual([a1.orderNumber]);
    expect(assignmentBriefs.map((brief) => brief.orderReference)).toEqual([a1.orderNumber]);
  }, 60_000);

  it("lets Property B independently retrieve only its own authorized information", async () => {
    const result = await buildSolverBriefs({ tenantId: tenantA, hotelId: hotelA2 });
    expect(result.hotelId).toBe(hotelA2);
    const text = JSON.stringify(result);
    expect(text).toContain(a2.orderNumber);
    expect(text).toContain(a2.wastageDescription);
    expect(text).not.toContain(a1.orderNumber);
    expect(text).not.toContain(a1.wastageDescription);
    expect(text).not.toContain(b1.orderNumber);
    // Property B's own unpriced product is counted.
    expect(result.unavailableReasons.some((reason) => /^1 live products are missing a unit price/.test(reason))).toBe(true);
    const orderBriefs = result.briefs.filter((brief) => brief.orderStatus === "APPROVED");
    expect(orderBriefs.map((brief) => brief.orderReference)).toEqual([a2.orderNumber]);
  }, 60_000);

  it("preserves tenant-wide access for an explicitly authorised multi-property role (owner without a hotel binding)", async () => {
    const scope = resolveSolverBriefScope({ platformRole: "HOTEL", role: "OWNER", tenantId: tenantA, hotelId: null });
    expect(scope).toEqual({ ok: true, tenantId: tenantA, hotelId: null, scope: "TENANT" });
    if (!scope.ok) return;
    const result = await buildSolverBriefs({ tenantId: scope.tenantId, hotelId: scope.hotelId });
    expect(result.scope).toBe("TENANT");
    const text = JSON.stringify(result);
    expect(text).toContain(a1.orderNumber);
    expect(text).toContain(a2.orderNumber);
    expect(text).not.toContain(b1.orderNumber);
    expect(result.unavailableReasons.some((reason) => /^1 live products are missing a unit price/.test(reason))).toBe(true);
  }, 60_000);

  it("keeps administrator access tenant-wide within its tenant (no property filter)", async () => {
    const scope = resolveSolverBriefScope({ platformRole: "ADMIN", role: "OWNER", tenantId: tenantA, hotelId: null });
    expect(scope).toEqual({ ok: true, tenantId: tenantA, hotelId: null, scope: "TENANT" });
    if (!scope.ok) return;
    const result = await buildSolverBriefs({ tenantId: scope.tenantId, hotelId: scope.hotelId });
    expect(result.scope).toBe("TENANT");
    const refs = result.briefs.filter((brief) => brief.orderStatus === "APPROVED").map((brief) => brief.orderReference);
    expect(refs).toEqual(expect.arrayContaining([a1.orderNumber, a2.orderNumber]));
    expect(refs).not.toContain(b1.orderNumber);
  }, 60_000);

  it("refuses a hotel role with no property binding instead of widening it to the tenant", () => {
    for (const role of ["GM", "FINANCIAL_CONTROLLER", "RECEIVING_CLERK"]) {
      expect(resolveSolverBriefScope({ platformRole: "HOTEL", role, tenantId: tenantA, hotelId: null })).toMatchObject({
        ok: false,
        status: 403,
        error: "SOLVER_PROPERTY_SCOPE_REQUIRED",
      });
    }
  });

  it("keeps cross-tenant isolation intact for the second tenant", async () => {
    const result = await buildSolverBriefs({ tenantId: tenantB, hotelId: null });
    const text = JSON.stringify(result);
    expect(text).toContain(b1.orderNumber);
    expect(text).not.toContain(a1.orderNumber);
    expect(text).not.toContain(a2.orderNumber);
  }, 60_000);
});
