import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({ actor: vi.fn(), permission: vi.fn(), tenants: vi.fn(), orders: vi.fn(), auditFindMany: vi.fn() }));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: m.tenants }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: vi.fn() }));
vi.mock("@/lib/auth/v2-authority", () => ({ evaluateV2Authority: vi.fn() }));
// The list route also asks the audit log which orders moved without ETA clearance,
// so the client under test carries that reader too. An empty result means none did.
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findMany: m.orders }, auditLog: { findMany: m.auditFindMany } } }));

import { GET } from "@/app/api/v2/orders/route";

describe("platform-admin order review", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" });
    m.permission.mockResolvedValue(undefined);
    m.tenants.mockResolvedValue([{ id: "hotel-tenant", name: "Cairo Hotel Group" }]);
    m.orders.mockResolvedValue([]);
    m.auditFindMany.mockResolvedValue([]);
  });

  it("lists a selected active hotel organization's orders for payment guarantee review", async () => {
    const response = await GET(new Request("https://hotelsvendors.com/api/v2/orders?tenantId=hotel-tenant"));

    expect(response.status).toBe(200);
    expect(m.orders).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "hotel-tenant", deletedAt: null } }));
    expect(await response.json()).toMatchObject({ tenants: [{ id: "hotel-tenant", name: "Cairo Hotel Group" }] });
  });

  it("returns the ETA state derived from the recorded delivery commitment", async () => {
    m.orders.mockResolvedValue([{ id: "order-a", status: "CONFIRMED", estimatedDelivery: null, paymentGuaranteed: true, items: [] }]);

    const response = await GET(new Request("https://hotelsvendors.com/api/v2/orders?tenantId=hotel-tenant"));

    expect((await response.json()).orders[0]).toMatchObject({ id: "order-a", etaCompliance: "MISSING" });
  });
});
