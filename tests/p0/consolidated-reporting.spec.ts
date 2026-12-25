import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  hotels: vi.fn(),
  orders: vi.fn(),
  invoices: vi.fn(),
  payments: vi.fn(),
  grns: vi.fn(),
  journals: vi.fn(),
  getActor: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    hotel: { findMany: m.hotels },
    order: { findMany: m.orders },
    invoice: { findMany: m.invoices },
    payment: { findMany: m.payments },
    goodsReceiptNote: { findMany: m.grns },
    journalEntry: { findMany: m.journals },
  },
}));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));

import {
  buildConsolidatedReport,
  resolveConsolidatedScope,
} from "@/lib/reporting/consolidated";
import { GET } from "@/app/api/v2/reports/consolidated/route";

const now = new Date("2026-12-24T12:00:00.000Z");

describe("consolidated report scope", () => {
  it("allows ADMIN tenant-wide and group roles without hotelId tenant-wide", () => {
    expect(resolveConsolidatedScope({ platformRole: "ADMIN", role: "OWNER", hotelId: null })).toEqual({ ok: true, mode: "TENANT", hotelId: null });
    expect(resolveConsolidatedScope({ platformRole: "HOTEL", role: "OWNER", hotelId: null })).toEqual({ ok: true, mode: "TENANT", hotelId: null });
    expect(resolveConsolidatedScope({ platformRole: "HOTEL", role: "REGIONAL_GM", hotelId: null })).toEqual({ ok: true, mode: "TENANT", hotelId: null });
  });

  it("scopes property finance roles to their own property and refuses others", () => {
    expect(resolveConsolidatedScope({ platformRole: "HOTEL", role: "GM", hotelId: "hotel-1" })).toEqual({ ok: true, mode: "PROPERTY", hotelId: "hotel-1" });
    expect(resolveConsolidatedScope({ platformRole: "HOTEL", role: "RECEIVING_CLERK", hotelId: "hotel-1" }).ok).toBe(false);
    expect(resolveConsolidatedScope({ platformRole: "HOTEL", role: "GM", hotelId: null }).ok).toBe(false);
    expect(resolveConsolidatedScope({ platformRole: "SUPPLIER", role: "OWNER", hotelId: null }).ok).toBe(false);
    expect(resolveConsolidatedScope(null).status).toBe(401);
  });
});

describe("buildConsolidatedReport", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.hotels.mockResolvedValue([{ id: "h1", name: "Cairo Plaza" }, { id: "h2", name: "Alexandria Bay" }]);
    m.orders.mockResolvedValue([
      { id: "o1", hotelId: "h1", supplierId: "s1", status: "APPROVED", subtotal: 1000, total: 1140, currency: "EGP" },
      { id: "o2", hotelId: "h1", supplierId: "s1", status: "DELIVERED", subtotal: 500, total: 570, currency: "EGP" },
      { id: "o3", hotelId: "h2", supplierId: "s2", status: "IN_TRANSIT", subtotal: 200, total: 228, currency: "USD" },
    ]);
    m.invoices.mockResolvedValue([
      { hotelId: "h1", status: "VALIDATED", paymentStatus: "UNPAID", total: 570, currency: "EGP" },
      { hotelId: "h1", status: "DRAFT", paymentStatus: "UNPAID", total: 200, currency: "EGP" },
      { hotelId: "h2", status: "ISSUED", paymentStatus: "OVERDUE", total: 228, currency: "USD" },
    ]);
    m.payments.mockResolvedValue([
      { hotelId: "h1", status: "PAID", amount: 300, currency: "EGP", paidAt: new Date() },
      { hotelId: "h1", status: "PAID", amount: 50, currency: "EGP", paidAt: null },
      { hotelId: "h2", status: "PENDING", amount: 100, currency: "USD", paidAt: null },
    ]);
    m.grns.mockResolvedValue([
      { hotelId: "h1", status: "PARTIALLY_ACCEPTED", lineItems: [{ rejectedQuantity: 2 }] },
      { hotelId: "h2", status: "ACCEPTED", lineItems: [{ rejectedQuantity: 0 }] },
    ]);
    m.journals.mockResolvedValue([
      { hotelId: "h1", totalDebit: 500 },
      { hotelId: "h2", totalDebit: 200 },
    ]);
  });

  it("keeps open commitments, invoiced, confirmed-paid and posted receipts distinct per property and currency", async () => {
    const report = await buildConsolidatedReport({ tenantId: "tenant-a", now });
    expect(report.scope).toEqual({ mode: "TENANT", hotelId: null });
    expect(report.properties).toHaveLength(2);
    const h1 = report.properties.find((p) => p.hotelId === "h1")!;
    expect(h1.orders).toEqual({ total: 2, openCommitments: { EGP: 1000 }, deliveredOrders: 1 });
    expect(h1.invoices.issued).toEqual({ EGP: 570 });
    expect(h1.invoices.byStatus).toEqual({ VALIDATED: 1, DRAFT: 1 });
    expect(h1.invoices.unpaidOrOverdue).toBe(2);
    // PAID without paidAt is NOT confirmed
    expect(h1.payments.confirmedPaid).toEqual({ EGP: 300 });
    expect(h1.payments.unconfirmedPaidRecords).toBe(1);
    expect(h1.receipts).toEqual({ discrepancyGrns: 1, rejectedQuantity: 2, postedReceiptsDebit: 500 });
    expect(h1.suppliers).toEqual({ distinctCount: 1, topByOrders: [{ supplierId: "s1", orders: 2, deliveredOrders: 1 }] });

    const h2 = report.properties.find((p) => p.hotelId === "h2")!;
    expect(h2.orders.openCommitments).toEqual({ USD: 200 });
    expect(h2.payments.confirmedPaid).toEqual({});
    expect(h2.receipts.discrepancyGrns).toBe(0);

    // consolidated buckets stay per-currency; never merged into one number
    expect(report.consolidated).toMatchObject({
      propertyCount: 2, ordersTotal: 3, deliveredOrders: 1,
      openCommitments: { EGP: 1000, USD: 200 },
      issuedInvoices: { EGP: 570, USD: 228 },
      confirmedPaid: { EGP: 300 },
      discrepancyGrns: 1, rejectedQuantity: 2, postedReceiptsDebit: 700,
    });
    expect(report.unavailableDimensions.join(" ")).toMatch(/DepartmentBudget has no hotelId/);
    expect(report.unavailableDimensions.join(" ")).toMatch(/cost-centre/i);
    expect(report.unavailableDimensions.join(" ")).toMatch(/PAID without a recorded paidAt/);
    // tenant isolation: every query scoped to actor tenant; no cross-tenant hotel filter for TENANT mode
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", deletedAt: null });
    expect(m.orders.mock.calls[0][0].where.hotelId).toBeUndefined();
    expect(m.invoices.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a" });
    expect(m.journals.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", status: "POSTED", sourceType: "GOODS_RECEIPT_NOTE" });
  });

  it("applies property scope when a hotelId is supplied and documents the single-property limit", async () => {
    m.hotels.mockResolvedValue([{ id: "h1", name: "Cairo Plaza" }]);
    const report = await buildConsolidatedReport({ tenantId: "tenant-a", hotelId: "h1", now });
    expect(report.scope).toEqual({ mode: "PROPERTY", hotelId: "h1" });
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "h1" });
    expect(m.journals.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "h1" });
    expect(report.unavailableDimensions.join(" ")).toMatch(/Single-property scope/);
  });
});

describe("GET /api/v2/reports/consolidated", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns 401/403 for unauthenticated and non-authorized roles", async () => {
    m.getActor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "t1", platformRole: "HOTEL", role: "RECEIVING_CLERK", hotelId: "h1" });
    expect((await GET()).status).toBe(403);
  });

  it("serves the tenant-scoped report to a group owner", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", role: "OWNER", hotelId: null });
    m.hotels.mockResolvedValue([]);
    m.orders.mockResolvedValue([]);
    m.invoices.mockResolvedValue([]);
    m.payments.mockResolvedValue([]);
    m.grns.mockResolvedValue([]);
    m.journals.mockResolvedValue([]);
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.scope).toEqual({ mode: "TENANT", hotelId: null });
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(m.hotels.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a" });
  });
});
