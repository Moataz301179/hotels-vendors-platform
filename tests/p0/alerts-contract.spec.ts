import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  products: vi.fn(),
  orders: vi.fn(),
  invoices: vi.fn(),
  opportunities: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requireAnyPermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findMany: m.products },
    order: { findMany: m.orders },
    invoice: { findMany: m.invoices },
    opportunity: { findMany: m.opportunities },
  },
}));

import { GET } from "@/app/api/v2/alerts/route";

const READ_PERMISSIONS = ["order:read", "product:read", "invoice:read", "shipping:read", "report:read"];

describe("tenant operational alerts contract", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" });
    m.permission.mockResolvedValue(undefined);
    m.products.mockResolvedValue([{ id: "product-1", name: "Bath towels", sku: "TOW-1", stockQuantity: 2, reorderPoint: 10 }]);
    m.orders.mockResolvedValue([{ id: "order-1", orderNumber: "HV-1001", total: "2500", currency: "EGP", createdAt: new Date("2026-10-12T10:00:00Z") }]);
    m.invoices.mockResolvedValue([{ id: "invoice-1", invoiceNumber: "INV-1", total: "900", currency: "EGP", dueDate: new Date("2026-10-01T00:00:00Z") }]);
    m.opportunities.mockResolvedValue([{ id: "opp-1", title: "Consolidate towel demand", status: "ACTION_READY", potentialImpact: "700" }]);
  });

  it("rejects unauthenticated reads before permission checks or record queries", async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
    expect(m.permission).not.toHaveBeenCalled();
    expect(m.products).not.toHaveBeenCalled();
    expect(m.orders).not.toHaveBeenCalled();
  });

  it("requires at least one read permission before any database query and returns 403 when denied", async () => {
    m.permission.mockRejectedValue(new PermissionDeniedError("no read grants"));
    const response = await GET();
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: "ALERTS_PERMISSION_REQUIRED" });
    expect(m.permission).toHaveBeenCalledWith(
      { userId: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" },
      READ_PERMISSIONS,
    );
    expect(m.products).not.toHaveBeenCalled();
    expect(m.orders).not.toHaveBeenCalled();
    expect(m.invoices).not.toHaveBeenCalled();
    expect(m.opportunities).not.toHaveBeenCalled();
  });

  it("returns only tenant-derived inventory, approval, cashflow and intelligence signals", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.source).toBe("tenant operational records");
    expect(body.alerts.map((alert: { kind: string }) => alert.kind)).toEqual([
      "inventory", "approval", "cashflow", "intelligence",
    ]);
    expect(body.alerts[0]).toMatchObject({ id: "inventory:product-1", severity: "warning" });
    expect(body.alerts[2]).toMatchObject({ id: "cashflow:invoice-1", severity: "critical" });
    expect(m.products.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", deletedAt: null, status: "ACTIVE" });
    expect(m.orders.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", status: "PENDING_APPROVAL" });
    expect(m.invoices.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", paymentStatus: { in: ["UNPAID", "OVERDUE", "PARTIALLY_PAID"] } });
    expect(m.opportunities.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-1", status: { in: ["ACTION_READY", "RFQ_SENT", "RESULT_PENDING"] } });
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
});
