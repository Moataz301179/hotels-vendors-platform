import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  orders: vi.fn(),
  suppliers: vi.fn(),
  grns: vi.fn(),
  disputes: vi.fn(),
  invoices: vi.fn(),
  getActor: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findMany: m.orders },
    supplier: { findMany: m.suppliers },
    goodsReceiptNote: { findMany: m.grns },
    dispute: { findMany: m.disputes },
    invoice: { findMany: m.invoices },
  },
}));
vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));

import {
  buildSupplierPerformanceBriefs,
  classifyPerformanceData,
} from "@/lib/procurement/solver/supplier-performance";
import { GET } from "@/app/api/v2/intelligence/solver/suppliers/route";

const now = new Date("2026-12-24T12:00:00.000Z");
const day = (offset: number) => new Date(now.getTime() + offset * 86_400_000);

describe("supplier performance data confidence", () => {
  it("requires at least three delivered orders for SUFFICIENT confidence", () => {
    expect(classifyPerformanceData({ deliveredOrders: 3, invoicesIssued: 0 })).toEqual({ dataStatus: "SUFFICIENT", confidence: "HIGH" });
    expect(classifyPerformanceData({ deliveredOrders: 2, invoicesIssued: 5 })).toEqual({ dataStatus: "PROVISIONAL", confidence: "MEDIUM" });
    expect(classifyPerformanceData({ deliveredOrders: 0, invoicesIssued: 0 })).toEqual({ dataStatus: "INSUFFICIENT", confidence: "LOW" });
  });
});

describe("Solver supplier performance briefs", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.suppliers.mockResolvedValue([
      { id: "sup-a", name: "Nile Foods" },
      { id: "sup-b", name: "Delta Linens" },
    ]);
    m.orders.mockResolvedValue([
      { id: "o1", supplierId: "sup-a", status: "DELIVERED", estimatedDelivery: day(1), updatedAt: day(2) },
      { id: "o2", supplierId: "sup-a", status: "DELIVERED", estimatedDelivery: day(2), updatedAt: day(1) },
      { id: "o3", supplierId: "sup-a", status: "DELIVERED", estimatedDelivery: day(1), updatedAt: day(3) },
      { id: "o4", supplierId: "sup-a", status: "DELIVERED", estimatedDelivery: day(4), updatedAt: day(5) },
      { id: "o5", supplierId: "sup-b", status: "PENDING_APPROVAL", estimatedDelivery: null, updatedAt: day(0) },
    ]);
    m.grns.mockResolvedValue([
      { orderId: "o1", acceptedAt: day(1), receivedAt: day(1) },
      { orderId: "o2", acceptedAt: day(1), receivedAt: day(1) },
      { orderId: "o3", acceptedAt: day(3), receivedAt: day(3) },
    ]);
    m.disputes.mockResolvedValue([{ orderId: "o3" }]);
    m.invoices.mockResolvedValue([
      { supplierId: "sup-a", status: "ISSUED", etaStatus: "ACCEPTED" },
      { supplierId: "sup-a", status: "VALIDATED", etaStatus: "REJECTED" },
      { supplierId: "sup-a", status: "DRAFT", etaStatus: "PENDING" },
    ]);
  });

  it("computes an evidence-backed scorecard for a supplier with sufficient deliveries", async () => {
    const result = await buildSupplierPerformanceBriefs({ tenantId: "tenant-a", hotelId: "hotel-1", now });
    expect(result.scope).toBe("HOTEL");
    const a = result.suppliers.find((s) => s.supplierId === "sup-a")!;
    // o1 & o2 completed by their estimate; o3 (GRN day+3 vs day+1) and o4 (no GRN, updated after day+4) are late.
    expect(a.inputs).toEqual({ deliveredOrders: 4, onTimeOrders: 2, disputedOrders: 1, invoicesIssued: 2, etaRejectedInvoices: 1 });
    expect(a.dataStatus).toBe("SUFFICIENT");
    expect(a.confidence).toBe("HIGH");
    expect(a.scorecard.grade).toMatch(/^[A-D]$/);
    expect(a.evidence.join(" ")).toMatch(/2 of 4 delivered order\(s\) with a delivery commitment were completed on time/);
    expect(a.evidence.join(" ")).toMatch(/private to the ordering hotel/i);
    expect(a.suggestedNext).toMatch(/private scorecard/i);
    // tenant + hotel scoping on orders; tenant scoping on invoices; GRNs only for tenant + delivered orders
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1", deletedAt: null });
    expect(m.grns.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", status: { in: ["ACCEPTED", "PARTIALLY_ACCEPTED"] } });
    expect(m.invoices.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1" });
  });

  it("never asserts a performance score from insufficient evidence", async () => {
    const result = await buildSupplierPerformanceBriefs({ tenantId: "tenant-a", now });
    expect(result.scope).toBe("TENANT");
    const b = result.suppliers.find((s) => s.supplierId === "sup-b")!;
    expect(b.dataStatus).toBe("INSUFFICIENT");
    expect(b.confidence).toBe("LOW");
    expect(b.brief).toMatch(/insufficient evidence/i);
    expect(b.suggestedNext).toMatch(/at least three completed deliveries/i);
    // TENANT scope must not filter orders/invoices by hotelId
    expect(m.orders.mock.calls[0][0].where.hotelId).toBeUndefined();
    expect(m.invoices.mock.calls[0][0].where.hotelId).toBeUndefined();
  });

  it("returns an honest unavailable reason when the scope has no orders", async () => {
    m.orders.mockResolvedValue([]);
    const result = await buildSupplierPerformanceBriefs({ tenantId: "tenant-a", now });
    expect(result.suppliers).toEqual([]);
    expect(result.unavailableReasons.join(" ")).toMatch(/No orders exist/);
    expect(m.suppliers).not.toHaveBeenCalled();
  });
});

describe("GET /api/v2/intelligence/solver/suppliers", () => {
  beforeEach(() => vi.resetAllMocks());

  it("requires authentication and HOTEL/ADMIN role", async () => {
    m.getActor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "t1", platformRole: "SUPPLIER", hotelId: null });
    expect((await GET()).status).toBe(403);
  });

  it("scopes HOTEL actors to their property and ADMIN to the tenant", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", hotelId: "hotel-1" });
    m.orders.mockResolvedValue([]);
    let response = await GET();
    expect(response.status).toBe(200);
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1" });
    expect(response.headers.get("Cache-Control")).toContain("no-store");

    vi.clearAllMocks();
    m.getActor.mockResolvedValue({ id: "u2", tenantId: "tenant-a", platformRole: "ADMIN", hotelId: null });
    m.orders.mockResolvedValue([]);
    response = await GET();
    expect(response.status).toBe(200);
    expect(m.orders.mock.calls[0][0].where.hotelId).toBeUndefined();
  });
});
