import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(), requirePermission: vi.fn(), property: vi.fn(), propertyFindMany: vi.fn(), managed: vi.fn(),
  audit: vi.fn(), transaction: vi.fn(),
  pilotInvoiceCreate: vi.fn(),
  exceptionFindFirst: vi.fn(), exceptionUpdate: vi.fn(), exceptionUpsert: vi.fn(), exceptionFindMany: vi.fn(),
  habitUpsert: vi.fn(),
  weeklyUpsert: vi.fn(), weeklyFindMany: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: mocks.actor }));
vi.mock("@/lib/auth/rbac", () => ({
  PermissionDeniedError: class PermissionDeniedError extends Error {},
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: mocks.managed }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: mocks.audit }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    property: { findFirst: mocks.property, findMany: mocks.propertyFindMany },
    pilotInvoice: { create: mocks.pilotInvoiceCreate },
    pilotException: { findMany: mocks.exceptionFindMany, findFirst: mocks.exceptionFindFirst, update: mocks.exceptionUpdate, upsert: mocks.exceptionUpsert },
    pilotHabitEvent: { upsert: mocks.habitUpsert },
    pilotWeeklyMetric: { upsert: mocks.weeklyUpsert, findMany: mocks.weeklyFindMany },
    $transaction: mocks.transaction,
  },
}));

import { PermissionDeniedError } from "@/lib/auth/rbac";
import { POST as postInvoice } from "@/app/api/v2/pilot/properties/[propertyId]/invoices/route";
import { PATCH as patchException } from "@/app/api/v2/pilot/properties/[propertyId]/exceptions/route";
import { PUT as putWeekly } from "@/app/api/v2/pilot/properties/[propertyId]/weekly/route";
import { countHabitDays, recordQueueOpen } from "@/lib/pilot/habit";
import { syncPilotExceptions } from "@/lib/pilot/exceptions";
import { loadPilotScorecard, weeklyRowsToInput } from "@/lib/pilot/weekly";
import { scoreProperty } from "@/lib/pilot/scorecard";

const property = { id: "prop-1", name: "Hurghada Resort", city: "Hurghada", hotelId: "hotel-1", tenantId: "tenant-1", roomCount: 100, revenueCurrency: null };
const hotelActor = { id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL", hotelId: null, role: "OWNER" };
const ctx = (propertyId = "prop-1") => ({ params: Promise.resolve({ propertyId }) });
const jsonRequest = (method: string, body: unknown) => new Request("https://example.test/api/v2/pilot?tenantId=foreign", {
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});
const invoiceBody = {
  supplierName: "Delta Linen", invoiceNumber: "INV-1042", invoiceDate: "2026-12-20", category: "LINEN", source: "WHATSAPP_PDF",
  lines: [{ description: "Bath towel 70x140", quantity: 200, unit: "piece", unitPrice: 85 }],
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requirePermission.mockResolvedValue(undefined);
  mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<unknown>) => run({
    pilotInvoice: { create: mocks.pilotInvoiceCreate },
    pilotException: { update: mocks.exceptionUpdate },
    pilotWeeklyMetric: { upsert: mocks.weeklyUpsert },
  }));
});

describe("POST pilot invoices", () => {
  it("rejects an unauthenticated caller and a role outside HOTEL/ADMIN", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await postInvoice(jsonRequest("POST", invoiceBody), ctx())).status).toBe(401);

    mocks.actor.mockResolvedValue({ ...hotelActor, platformRole: "SUPPLIER" });
    expect((await postInvoice(jsonRequest("POST", invoiceBody), ctx())).status).toBe(403);
    expect(mocks.requirePermission).not.toHaveBeenCalled();
  });

  it("rejects a caller whose role lacks order:create", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.requirePermission.mockRejectedValue(new PermissionDeniedError("missing"));
    const response = await postInvoice(jsonRequest("POST", invoiceBody), ctx());
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "ORDER_CREATE_PERMISSION_REQUIRED" });
  });

  it("returns the validation issue instead of writing a malformed invoice", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    const response = await postInvoice(jsonRequest("POST", { ...invoiceBody, lines: [] }), ctx());
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("INVALID_INVOICE_INPUT");
    expect(mocks.property).not.toHaveBeenCalled();
  });

  it("refuses another tenant's property and never reads the query string tenant", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(null);
    const response = await postInvoice(jsonRequest("POST", invoiceBody), ctx("foreign-property"));
    expect(response.status).toBe(404);
    expect(mocks.property.mock.calls[0][0].where).toMatchObject({ id: "foreign-property", tenantId: "tenant-1", deletedAt: null });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("records the invoice with server-computed line totals and an audit entry", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    mocks.pilotInvoiceCreate.mockResolvedValue({
      id: "pinv-1", supplierName: "Delta Linen", invoiceNumber: "INV-1042", category: "LINEN", currency: "EGP",
      subtotal: new Prisma.Decimal(17000), tax: new Prisma.Decimal(0), total: new Prisma.Decimal(17000), source: "WHATSAPP_PDF", lines: [{ id: "line-1" }],
    });

    const response = await postInvoice(jsonRequest("POST", invoiceBody), ctx());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ invoice: { id: "pinv-1", invoiceNumber: "INV-1042", total: "17000", lineCount: 1 } });

    const create = mocks.pilotInvoiceCreate.mock.calls[0][0].data;
    expect(create).toMatchObject({ tenantId: "tenant-1", propertyId: "prop-1", supplierName: "Delta Linen", category: "LINEN", total: new Prisma.Decimal(17000) });
    expect(create.lines.create[0]).toMatchObject({ description: "Bath towel 70x140", unit: "piece", quantity: new Prisma.Decimal(200), lineTotal: new Prisma.Decimal(17000) });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "INVOICE", actionType: "CREATED", tenantId: "tenant-1", actorId: "user-1",
      changes: expect.objectContaining({ kind: "PILOT_INVOICE", propertyId: "prop-1", invoiceNumber: "INV-1042" }),
    }), expect.anything());
  });

  it("refuses a duplicate invoice number for the same supplier and property", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    mocks.pilotInvoiceCreate.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002", clientVersion: "test" }));
    const response = await postInvoice(jsonRequest("POST", invoiceBody), ctx());
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe("DUPLICATE_INVOICE");
  });
});

describe("PATCH pilot exceptions", () => {
  const body = { exceptionId: "ex-1", verdict: "TRUE_POSITIVE" };

  it("rejects unauthenticated, forbidden and malformed requests", async () => {
    mocks.actor.mockResolvedValue(null);
    expect((await patchException(jsonRequest("PATCH", body), ctx())).status).toBe(401);

    mocks.actor.mockResolvedValue({ ...hotelActor, platformRole: "SHIPPING" });
    expect((await patchException(jsonRequest("PATCH", body), ctx())).status).toBe(403);

    mocks.actor.mockResolvedValue(hotelActor);
    expect((await patchException(jsonRequest("PATCH", { ...body, verdict: "MAYBE" }), ctx())).status).toBe(400);
  });

  it("marks an exception only inside the property's tenant and records the change", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    mocks.exceptionFindFirst.mockResolvedValue({ id: "ex-1", fingerprint: "RECEIPT_GAP:o:i", kind: "RECEIPT_GAP", verdict: "OPEN" });
    const markedAt = new Date("2026-12-28T10:00:00.000Z");
    mocks.exceptionUpdate.mockResolvedValue({ id: "ex-1", verdict: "TRUE_POSITIVE", verdictNote: "short delivery confirmed", markedAt });

    const response = await patchException(jsonRequest("PATCH", { ...body, note: "short delivery confirmed" }), ctx());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ exception: { id: "ex-1", verdict: "TRUE_POSITIVE" } });
    expect(mocks.exceptionFindFirst.mock.calls[0][0].where).toEqual({ id: "ex-1", tenantId: "tenant-1", propertyId: "prop-1" });
    expect(mocks.exceptionUpdate.mock.calls[0][0]).toMatchObject({ where: { id: "ex-1" }, data: { verdict: "TRUE_POSITIVE", verdictNote: "short delivery confirmed", markedById: "user-1" } });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "HOTEL", actionType: "UPDATED", tenantId: "tenant-1",
      changes: expect.objectContaining({ kind: "PILOT_EXCEPTION_MARKED", from: "OPEN", to: "TRUE_POSITIVE" }),
    }), expect.anything());
  });

  it("returns 404 for an exception outside the property scope", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    mocks.exceptionFindFirst.mockResolvedValue(null);
    const response = await patchException(jsonRequest("PATCH", body), ctx());
    expect(response.status).toBe(404);
    expect(mocks.exceptionUpdate).not.toHaveBeenCalled();
  });
});

describe("PUT weekly scorecard", () => {
  const body = { week: 2, invoiceCaptureRate: 0.92, invoiceMatchRate48h: 0.96, exceptionTruePositiveRate: 0.85, exceptionAlertsPerWeek: 5, queueOpenDays: 5, asksReturned: true };

  it("rejects an invalid share and unauthorised callers", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    const invalid = await putWeekly(jsonRequest("PUT", { ...body, invoiceCaptureRate: 1.5 }), ctx());
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error).toBe("INVALID_WEEKLY_INPUT");

    mocks.actor.mockResolvedValue(null);
    expect((await putWeekly(jsonRequest("PUT", body), ctx())).status).toBe(401);
  });

  it("upserts the week for the scoped property and returns the per-property criteria score", async () => {
    mocks.actor.mockResolvedValue(hotelActor);
    mocks.property.mockResolvedValue(property);
    const response = await putWeekly(jsonRequest("PUT", body), ctx());
    expect(response.status).toBe(200);
    const payload = await response.json() as { propertyId: string; week: number; score: { criteria: Record<string, boolean> } };
    expect(payload).toMatchObject({ propertyId: "prop-1", week: 2 });
    expect(Object.keys(payload.score.criteria)).toEqual(["invoiceCapture", "reconciliationIntegrity", "exceptionQuality", "habit", "repeatBehaviour", "value"]);
    expect(mocks.weeklyUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_week: { tenantId: "tenant-1", propertyId: "prop-1", week: 2 } },
      create: { tenantId: "tenant-1", propertyId: "prop-1", week: 2, updatedById: "user-1" },
    });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({
      entityName: "HOTEL", actionType: "UPDATED", changes: expect.objectContaining({ kind: "PILOT_WEEKLY_METRIC", week: 2 }),
    }), expect.anything());
  });
});

describe("habit instrumentation and exception sync", () => {
  it("records one queue-open event per user, property and day, scoped to the property", async () => {
    mocks.property.mockResolvedValue(property);
    await recordQueueOpen(hotelActor, "prop-1", new Date("2026-12-28T15:00:00.000Z"));
    expect(mocks.habitUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_userId_day_kind: { tenantId: "tenant-1", propertyId: "prop-1", userId: "user-1", day: new Date("2026-12-28T00:00:00.000Z"), kind: "QUEUE_OPEN" } },
      update: {},
      create: { tenantId: "tenant-1", propertyId: "prop-1", userId: "user-1", day: new Date("2026-12-28T00:00:00.000Z"), kind: "QUEUE_OPEN" },
    });
    expect(countHabitDays([
      { day: new Date("2026-12-28T00:00:00.000Z") }, { day: new Date("2026-12-28T10:00:00.000Z") },
      { day: new Date("2026-12-29T00:00:00.000Z") }, { day: new Date("2027-01-02T00:00:00.000Z") },
    ], "2026-12-28", "2027-01-01")).toBe(2);
  });

  it("syncs derived exceptions without overwriting a recorded verdict and returns only active ones", async () => {
    mocks.exceptionFindMany.mockReset();
    mocks.exceptionFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: "ex-1" }]);
    const derived = [{ fingerprint: "NO_GRN:inv-1", kind: "NO_GRN" as const, title: "t", detail: "d", refType: "INVOICE", refId: "inv-1", amount: 100, currency: "EGP" }];
    const result = await syncPilotExceptions({ id: "prop-1", tenantId: "tenant-1" }, derived);
    expect(result.created).toBe(1);
    expect(mocks.exceptionUpsert.mock.calls[0][0].update).not.toHaveProperty("verdict");
    expect(mocks.exceptionUpsert.mock.calls[0][0]).toMatchObject({
      where: { tenantId_propertyId_fingerprint: { tenantId: "tenant-1", propertyId: "prop-1", fingerprint: "NO_GRN:inv-1" } },
      create: expect.objectContaining({ tenantId: "tenant-1", propertyId: "prop-1", verdict: "OPEN", amount: new Prisma.Decimal(100) }),
    });
    expect(mocks.exceptionFindMany.mock.calls[1][0].where).toMatchObject({ tenantId: "tenant-1", propertyId: "prop-1", fingerprint: { in: ["NO_GRN:inv-1"] } });
  });
});

describe("weekly scorecard loading", () => {
  it("maps stored weekly rows into the scorecard input, using the latest flags", () => {
    const input = weeklyRowsToInput("prop-1", [
      { week: 1, data: { invoiceCaptureRate: 0.95, asksReturned: false } },
      { week: 2, data: { invoiceCaptureRate: 0.9, asksReturned: true, priceVarianceAtLeast3Pct: true, firstPoPlaced: true, whatsappOnlyWeeks: 0, hvPersonDaysToFirstReconciliation: 7 } },
    ]);
    expect(input).toMatchObject({
      propertyId: "prop-1",
      weekly: [{ week: 1, invoiceCaptureRate: 0.95, asksReturned: false }, { week: 2, invoiceCaptureRate: 0.9, asksReturned: true }],
      asksReturned: true, priceVarianceAtLeast3Pct: true, firstPoPlaced: true, whatsappOnlyWeeks: 0,
      hvPersonDaysToFirstReconciliation: 7,
    });
    expect(scoreProperty(input).criteria.invoiceCapture).toBe(false);
  });

  it("returns no verdict until a property has weekly metrics, then evaluates the properties in scope", async () => {
    mocks.propertyFindMany.mockResolvedValue([
      { id: "prop-1", name: "Hurghada Resort", city: "Hurghada", roomCount: 100, tenantId: "tenant-1" },
      { id: "prop-2", name: "Sharm Retreat", city: "Sharm", roomCount: 80, tenantId: "tenant-1" },
    ]);
    mocks.weeklyFindMany.mockResolvedValueOnce([]);
    const empty = await loadPilotScorecard(hotelActor);
    expect(empty.verdict).toBeNull();
    expect(empty.properties.every((entry) => !entry.hasMetrics)).toBe(true);

    mocks.weeklyFindMany.mockReset();
    mocks.weeklyFindMany.mockResolvedValueOnce([{ propertyId: "prop-1", week: 1, data: { invoiceCaptureRate: 0.95, queueOpenDays: 5 } }]);
    const partial = await loadPilotScorecard(hotelActor);
    expect(partial.verdict).not.toBeNull();
    expect(partial.verdict?.properties).toHaveLength(1);
    expect(partial.properties.find((entry) => entry.id === "prop-1")).toMatchObject({ hasMetrics: true, lastWeek: 1 });
    expect(partial.properties.find((entry) => entry.id === "prop-2")).toMatchObject({ hasMetrics: false, lastWeek: null });
    expect(partial.verdict?.success).toBe(false);
  });
});
