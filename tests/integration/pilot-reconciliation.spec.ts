import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { assertIntegrationTarget } from "../../scripts/neon-recovery-acceptance.mjs";

if (process.env.HV_RUN_DB_INTEGRATION !== "1") throw new Error("Refusing to run database integration tests without HV_RUN_DB_INTEGRATION=1.");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Refusing to run database integration tests without DATABASE_URL.");
assertIntegrationTarget(databaseUrl);

import { prisma } from "@/lib/prisma";
import { PilotError } from "@/lib/pilot/access";
import { recordPilotInvoice } from "@/lib/pilot/invoice-intake";
import { buildClosePack, refreshPilotClosePack } from "@/lib/pilot/close-pack";
import { markPilotException } from "@/lib/pilot/exceptions";
import { countHabitDays, recordQueueOpen } from "@/lib/pilot/habit";
import { getWeeklyMetrics, loadPilotScorecard, saveWeeklyMetric } from "@/lib/pilot/weekly";

const run = randomUUID().replaceAll("-", "").slice(0, 16);
const ids = {
  hotelTenant: `itp-hotel-${run}`, supplierTenant: `itp-supplier-${run}`, owner: `itp-owner-${run}`,
  hotel: "", property: "", supplier: "", towel: "", detergent: "",
};
const actor = { id: ids.owner, tenantId: ids.hotelTenant, platformRole: "HOTEL", hotelId: null, role: "OWNER" };

describe("pilot reconciliation pack against the isolated database", () => {
  beforeAll(async () => {
    await prisma.tenant.createMany({ data: [
      { id: ids.hotelTenant, name: `Pilot hotel ${run}`, slug: `itp-hotel-${run}`, type: "HOTEL_GROUP", status: "ACTIVE", taxId: `PH${run}`, verificationStatus: "VERIFIED" },
      { id: ids.supplierTenant, name: `Pilot supplier ${run}`, slug: `itp-supplier-${run}`, type: "SUPPLIER", status: "ACTIVE", taxId: `PS${run}`, verificationStatus: "VERIFIED" },
    ] });
    const role = await prisma.role.create({ data: { name: `itp-role-${run}`, tenantId: ids.hotelTenant } });
    const permissions = await Promise.all([
      prisma.permission.upsert({ where: { code: "order:create" }, update: {}, create: { code: "order:create", name: "Create procurement requests" } }),
      prisma.permission.upsert({ where: { code: "order:read" }, update: {}, create: { code: "order:read", name: "Read procurement orders" } }),
    ]);
    await prisma.rolePermission.createMany({ data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })) });

    const hotel = await prisma.hotel.create({ data: { commercialReg: 'CR-INT', tenantId: ids.hotelTenant, name: "Pilot Hurghada Resort", taxId: `PHotel${run}`, city: "Hurghada", governorate: "Red Sea", status: "ACTIVE", riskTier: "LOW" } });
    ids.hotel = hotel.id;
    const property = await prisma.property.create({ data: { tenantId: ids.hotelTenant, hotelId: hotel.id, name: "Pilot North Wing", address: "Hurghada", city: "Hurghada", governorate: "Red Sea", roomCount: 200 } });
    ids.property = property.id;
    const supplier = await prisma.supplier.create({ data: { commercialReg: 'CR-INT', tenantId: ids.supplierTenant, name: "Delta Linen", taxId: `PSup${run}`, email: `pilot-supplier-${run}@example.test`, city: "Cairo", governorate: "Cairo", status: "ACTIVE", isVerified: true } });
    ids.supplier = supplier.id;
    const towel = await prisma.product.create({ data: { tenantId: ids.supplierTenant, supplierId: supplier.id, sku: `ITP-T-${run}`, name: "Bath towel 70x140", category: "CONSUMABLES", subcategory: "Bed Linens", unitOfMeasure: "piece", unitPrice: 85, status: "ACTIVE" } });
    ids.towel = towel.id;
    const detergent = await prisma.product.create({ data: { tenantId: ids.supplierTenant, supplierId: supplier.id, sku: `ITP-D-${run}`, name: "Laundry Detergent 5kg", category: "CONSUMABLES", subcategory: "Cleaning", unitOfMeasure: "kg", unitPrice: 220, status: "ACTIVE" } });
    ids.detergent = detergent.id;
    await prisma.user.create({ data: { id: ids.owner, email: `pilot-owner-${run}@example.test`, name: "Pilot Owner", role: "OWNER", platformRole: "HOTEL", tenantId: ids.hotelTenant, hotelId: hotel.id, roleId: role.id } });

    // Order 1: fully matched, receipt accepted exactly 48h after the invoice was recorded.
    const order1 = await prisma.order.create({ data: {
      orderNumber: `IPO-1-${run}`, status: "DELIVERED", currency: "EGP", hotelId: hotel.id, propertyId: property.id, supplierId: supplier.id, requesterId: ids.owner, tenantId: ids.hotelTenant,
      subtotal: 850, vatAmount: 0, total: 850, shippingCost: 0, createdAt: new Date("2026-12-09T08:00:00.000Z"),
      items: { create: [{ productId: towel.id, quantity: 10, unitPrice: 85 }] },
    }, include: { items: true } });
    await prisma.goodsReceiptNote.create({ data: {
      grnNumber: `IGRN-1-${run}`, status: "ACCEPTED", orderId: order1.id, hotelId: hotel.id, supplierId: supplier.id, tenantId: ids.hotelTenant,
      acceptedAt: new Date("2026-12-12T09:00:00.000Z"), receivedAt: new Date("2026-12-12T09:00:00.000Z"),
      lineItems: { create: [{ orderItemId: order1.items[0].id, productId: towel.id, orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10 }] },
    } });
    const invoice1 = await prisma.invoice.create({ data: {
      invoiceNumber: `IINV-1-${run}`, issueDate: new Date("2026-12-10T00:00:00.000Z"), createdAt: new Date("2026-12-10T09:00:00.000Z"),
      orderId: order1.id, hotelId: hotel.id, supplierId: supplier.id, tenantId: ids.hotelTenant, currency: "EGP", subtotal: 850, vatAmount: 0, total: 850, status: "ISSUED",
    } });
    await prisma.payment.create({ data: { paymentNumber: `IPAY-1-${run}`, hotelId: hotel.id, tenantId: ids.hotelTenant, invoiceId: invoice1.id, amount: 850, currency: "EGP", status: "PAID", paidAt: new Date("2026-12-20T00:00:00.000Z") } });

    // Order 2: accepted quantity short of ordered — a receipt gap, no amount variance.
    const order2 = await prisma.order.create({ data: {
      orderNumber: `IPO-2-${run}`, status: "DELIVERED", currency: "EGP", hotelId: hotel.id, propertyId: property.id, supplierId: supplier.id, requesterId: ids.owner, tenantId: ids.hotelTenant,
      subtotal: 1100, vatAmount: 0, total: 1100, shippingCost: 0, createdAt: new Date("2026-12-11T08:00:00.000Z"),
      items: { create: [{ productId: detergent.id, quantity: 5, unitPrice: 220 }] },
    }, include: { items: true } });
    await prisma.goodsReceiptNote.create({ data: {
      grnNumber: `IGRN-2-${run}`, status: "PARTIALLY_ACCEPTED", orderId: order2.id, hotelId: hotel.id, supplierId: supplier.id, tenantId: ids.hotelTenant,
      acceptedAt: new Date("2026-12-13T09:00:00.000Z"), receivedAt: new Date("2026-12-13T09:00:00.000Z"),
      lineItems: { create: [{ orderItemId: order2.items[0].id, productId: detergent.id, orderedQuantity: 5, receivedQuantity: 4, acceptedQuantity: 4 }] },
    } });
    await prisma.invoice.create({ data: {
      invoiceNumber: `IINV-2-${run}`, issueDate: new Date("2026-12-13T00:00:00.000Z"), createdAt: new Date("2026-12-13T10:00:00.000Z"),
      orderId: order2.id, hotelId: hotel.id, supplierId: supplier.id, tenantId: ids.hotelTenant, currency: "EGP", subtotal: 880, vatAmount: 0, total: 880, status: "ISSUED",
    } });
  }, 90_000);

  afterAll(async () => {
    await prisma.$disconnect();
  }, 30_000);

  it("records an external invoice, refuses a duplicate, and builds the close pack from real records", async () => {
    const recorded = await recordPilotInvoice(actor, ids.property, {
      supplierName: "Delta Linen", invoiceNumber: `IEXT-${run}`, invoiceDate: "2026-12-08", category: "LINEN", currency: "EGP", source: "WHATSAPP_PDF",
      lines: [{ description: "Bath towel 70x140", quantity: 20, unit: "piece", unitPrice: 100 }],
    });
    expect(recorded.total).toBe("2000");
    await expect(recordPilotInvoice(actor, ids.property, {
      supplierName: "Delta Linen", invoiceNumber: `IEXT-${run}`, invoiceDate: "2026-12-08", category: "LINEN", currency: "EGP", source: "WHATSAPP_PDF",
      lines: [{ description: "Bath towel 70x140", quantity: 20, unit: "piece", unitPrice: 100 }],
    })).rejects.toMatchObject({ code: "DUPLICATE_INVOICE", status: 409 });

    const pack = await buildClosePack(actor, ids.property, { from: "2026-12-01", to: "2026-12-31" });
    expect(pack.invoices.map((invoice) => [invoice.source, invoice.status, invoice.paymentStatus, invoice.matchedWithin48h])).toEqual([
      ["PILOT", "NO_PO", "UNRECORDED", null],
      ["HV", "MATCHED", "PAID", true],
      ["HV", "QTY_VARIANCE", "UNPAID", null],
    ]);
    expect(pack.summary).toMatchObject({
      invoiceCount: 3, hvInvoiceCount: 2, externalInvoiceCount: 1, matchedCount: 1, matchedWithin48hCount: 1,
      unmatchedCount: 1, receiptGapCount: 1, varianceCount: 0, totalInvoiced: 3730, totalPaid: 850, opportunityTotal: 520,
    });
    expect(pack.exceptions.map((exception) => [exception.kind, exception.amount])).toEqual([["RECEIPT_GAP", 220]]);
    expect(pack.opportunities.map((opportunity) => [opportunity.kind, opportunity.amount])).toEqual([["PRICE_VARIANCE", 300], ["RECEIPT_GAP", 220]]);
  }, 60_000);

  it("persists derived exceptions, keeps a recorded verdict across refreshes, and records instrumented habit", async () => {
    const first = await refreshPilotClosePack(actor, ids.property, { from: "2026-12-01", to: "2026-12-31" });
    expect(first.exceptions).toHaveLength(1);
    const exception = first.exceptions[0];
    expect(exception.kind).toBe("RECEIPT_GAP");
    expect(exception.verdict).toBe("OPEN");

    const marked = await markPilotException(actor, ids.property, { exceptionId: exception.id, verdict: "TRUE_POSITIVE", note: "Short delivery confirmed on dock" });
    expect(marked).toMatchObject({ id: exception.id, verdict: "TRUE_POSITIVE", verdictNote: "Short delivery confirmed on dock" });

    const second = await refreshPilotClosePack(actor, ids.property, { from: "2026-12-01", to: "2026-12-31" });
    expect(second.exceptions[0]).toMatchObject({ id: exception.id, verdict: "TRUE_POSITIVE" });

    const foreign = { id: "other-user", tenantId: "other-tenant", platformRole: "HOTEL", hotelId: null };
    await expect(markPilotException(foreign, ids.property, { exceptionId: exception.id, verdict: "FALSE_POSITIVE" })).rejects.toBeInstanceOf(PilotError);

    await recordQueueOpen(actor, ids.property, new Date("2026-12-28T10:00:00.000Z"));
    await recordQueueOpen(actor, ids.property, new Date("2026-12-28T16:00:00.000Z"));
    await recordQueueOpen(actor, ids.property, new Date("2026-12-29T09:00:00.000Z"));
    const events = await prisma.pilotHabitEvent.findMany({ where: { tenantId: ids.hotelTenant, propertyId: ids.property } });
    expect(events).toHaveLength(2);
    expect(countHabitDays(events, "2026-12-28", "2027-01-03")).toBe(2);
  }, 60_000);

  it("saves a weekly scorecard and evaluates the group verdict from stored weeks", async () => {
    const saved = await saveWeeklyMetric(actor, ids.property, {
      week: 1, invoiceCaptureRate: 0.95, invoiceMatchRate48h: 0.96, exceptionTruePositiveRate: 0.9, exceptionAlertsPerWeek: 4,
      queueOpenDays: 5, calculatedOpportunities: 2, asksReturned: true, priceVarianceAtLeast3Pct: true, firstPoPlaced: true, whatsappOnlyWeeks: 0, hvPersonDaysToFirstReconciliation: 6,
    });
    expect(saved).toMatchObject({ propertyId: ids.property, week: 1 });
    expect(saved.score.criteria.reconciliationIntegrity).toBe(true);
    expect(saved.score.criteria.value).toBe(false);

    const metrics = await getWeeklyMetrics(actor, ids.property);
    expect(metrics).toHaveLength(1);
    expect(metrics[0].data.queueOpenDays).toBe(5);

    const scorecard = await loadPilotScorecard(actor);
    expect(scorecard.verdict).not.toBeNull();
    expect(scorecard.verdict?.currentWeek).toBe(1);
    expect(scorecard.verdict?.properties[0].propertyId).toBe(ids.property);
    expect(scorecard.properties[0]).toMatchObject({ id: ids.property, hasMetrics: true, lastWeek: 1 });
    await expect(prisma.auditLog.count({ where: { tenantId: ids.hotelTenant, entityName: "INVOICE", actionType: "CREATED" } })).resolves.toBeGreaterThan(0);
  }, 60_000);
});
