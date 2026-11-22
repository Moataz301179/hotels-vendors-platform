import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  permission: vi.fn(),
  loadSession: vi.fn(),
  ensureCode: vi.fn(),
  confirmCode: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/mobile/phone-work", () => ({
  loadSession: m.loadSession,
  ensureDeliveryCode: m.ensureCode,
  confirmDeliveryCode: m.confirmCode,
}));

import { GET } from "@/app/api/v2/mobile/delivery-code/route";

const phone = { id: "user-1", tenantId: "tenant-1", platformRole: "HOTEL", role: "RECEIVING_CLERK" };
const hotelPlan = { workspace: "hotel", deskPath: null, capabilities: ["delivery-code"] };

function get(orderId?: string) {
  const url = orderId ? `https://hotelsvendors.com/api/v2/mobile/delivery-code?orderId=${orderId}` : "https://hotelsvendors.com/api/v2/mobile/delivery-code";
  return new Request(url);
}

describe("delivery-code GET RBAC and tenant scope", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(phone);
    m.permission.mockResolvedValue(undefined);
    m.loadSession.mockResolvedValue({ plan: hotelPlan, account: {}, permissions: ["order:read"] });
    m.ensureCode.mockResolvedValue({ available: true, code: "123456", confirmedAt: null, orderNumber: "PO-14" });
  });

  it("rejects an unauthenticated read before loading a session or permission", async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET(get("order-1"));
    expect(response.status).toBe(401);
    expect(m.loadSession).not.toHaveBeenCalled();
    expect(m.permission).not.toHaveBeenCalled();
    expect(m.ensureCode).not.toHaveBeenCalled();
  });

  it("keeps the desk-role check ahead of issuing a delivery code", async () => {
    m.loadSession.mockResolvedValue({ plan: { workspace: "desk", deskPath: "/orders" }, account: {}, permissions: [] });
    const response = await GET(get("order-1"));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: "MOBILE_DESK_REQUIRED" });
    expect(m.permission).not.toHaveBeenCalled();
    expect(m.ensureCode).not.toHaveBeenCalled();
  });

  it("requires order:read before any delivery-code lookup and returns 403 when denied", async () => {
    m.permission.mockRejectedValue(new PermissionDeniedError("no order:read"));
    const response = await GET(get("order-1"));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: "DELIVERY_CODE_PERMISSION_REQUIRED" });
    expect(m.permission).toHaveBeenCalledWith(
      { userId: "user-1", tenantId: "tenant-1", platformRole: "HOTEL" },
      "order:read",
    );
    expect(m.ensureCode).not.toHaveBeenCalled();
  });

  it("requires an orderId before issuing a code", async () => {
    const response = await GET(get());
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "ORDER_ID_REQUIRED" });
    expect(m.ensureCode).not.toHaveBeenCalled();
  });

  it("issues a tenant-scoped code for the requested order once the gate passes", async () => {
    const response = await GET(get("order-1"));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ available: true, code: "123456", orderNumber: "PO-14" });
    expect(m.ensureCode).toHaveBeenCalledWith(phone, hotelPlan, "order-1");
  });

  it("surfaces ORDER_NOT_FOUND without exposing another tenant's code", async () => {
    m.ensureCode.mockResolvedValue({ available: false, reason: "ORDER_NOT_FOUND" });
    const response = await GET(get("foreign-order"));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: "ORDER_NOT_FOUND" });
  });
});
