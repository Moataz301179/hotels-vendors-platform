import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const PaymentGuaranteeTransitionError = vi.hoisted(() => class PaymentGuaranteeTransitionError extends Error {});
const m = vi.hoisted(() => ({ actor: vi.fn(), permission: vi.fn(), order: vi.fn(), targetTenant: vi.fn(), recordGuarantee: vi.fn(), verifyEvidence: vi.fn() }));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/auth/authority-matrix", () => ({ PaymentGuaranteeTransitionError, setPaymentGuarantee: m.recordGuarantee }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenant: m.targetTenant }));
vi.mock("@/lib/fintech/guarantee-evidence", () => ({ verifyGuaranteeEvidence: m.verifyEvidence }));
vi.mock("@/lib/prisma", () => ({ prisma: { order: { findFirst: m.order } } }));

import { POST } from "@/app/api/v2/orders/guarantee/route";

const request = (body: object = { orderId: "order-a", method: "DIRECT", referenceCode: "BANK-12345", tenantId: "hotel-a" }) => new Request("https://hotelsvendors.com/api/v2/orders/guarantee", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

describe("payment guarantee verification boundary", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "hotel-gm", tenantId: "hotel-a", platformRole: "HOTEL", role: "GM" });
    m.permission.mockResolvedValue(undefined);
    m.order.mockResolvedValue({ id: "order-a", paymentGuaranteed: false, status: "PENDING_APPROVAL" });
    m.targetTenant.mockResolvedValue({ id: "hotel-a" });
    m.recordGuarantee.mockResolvedValue(undefined);
    m.verifyEvidence.mockResolvedValue({ ok: true, etaValidated: true, invoiceId: "inv-1", etaUuid: "eta-1", referenceCode: "BANK-12345", method: "DIRECT" });
  });

  it("rejects a hotel user attempting to self-certify a payment guarantee", async () => {
    const response = await POST(request());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "PAYMENT_GUARANTEE_VERIFICATION_REQUIRED" });
    expect(m.order).not.toHaveBeenCalled();
    expect(m.verifyEvidence).not.toHaveBeenCalled();
    expect(m.recordGuarantee).not.toHaveBeenCalled();
  });

  it("rejects guarantee verification after the approval stage has passed", async () => {
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "hotel-a", platformRole: "ADMIN", role: "ADMIN" });
    m.order.mockResolvedValue({ id: "order-a", paymentGuaranteed: false, status: "DELIVERED" });

    const response = await POST(request());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "ORDER_NOT_PENDING_APPROVAL" });
    expect(m.verifyEvidence).not.toHaveBeenCalled();
    expect(m.recordGuarantee).not.toHaveBeenCalled();
  });

  it("rejects when server-side evidence verification fails, even if the client asserts etaValidated", async () => {
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" });
    m.verifyEvidence.mockResolvedValue({ ok: false, code: "ETA_CLEARANCE_REQUIRED", message: "no cleared invoice" });

    const response = await POST(request({ orderId: "order-a", method: "DIRECT", tenantId: "hotel-a", referenceCode: "BANK-12345", etaValidated: true }));

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual(expect.objectContaining({ error: "ETA_CLEARANCE_REQUIRED" }));
    expect(m.recordGuarantee).not.toHaveBeenCalled();
  });

  it("requires a verifier reference, not just a method and boolean", async () => {
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" });

    const response = await POST(request({ orderId: "order-a", method: "DIRECT", tenantId: "hotel-a", etaValidated: true }));

    expect(response.status).toBe(400);
    expect(m.verifyEvidence).not.toHaveBeenCalled();
  });

  it("records a platform-verified guarantee using server-resolved evidence", async () => {
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" });

    const response = await POST(request({ orderId: "order-a", method: "DIRECT", tenantId: "hotel-a", referenceCode: "BANK-12345", etaValidated: false }));

    expect(response.status).toBe(201);
    expect(m.order).toHaveBeenCalledWith({ where: { id: "order-a", tenantId: "hotel-a", deletedAt: null }, select: { id: true, paymentGuaranteed: true, status: true } });
    expect(m.verifyEvidence).toHaveBeenCalledWith(expect.objectContaining({ orderId: "order-a", tenantId: "hotel-a", method: "DIRECT", referenceCode: "BANK-12345" }));
    expect(m.recordGuarantee).toHaveBeenCalledWith(expect.objectContaining({
      orderId: "order-a",
      tenantId: "hotel-a",
      verifiedBy: "platform-admin",
      etaValidated: true,
      etaUuid: "eta-1",
      referenceCode: "BANK-12345",
      guaranteeInvoiceId: "inv-1",
    }));
  });

  it("does not claim a guarantee when the pending-approval state changed during verification", async () => {
    m.actor.mockResolvedValue({ id: "platform-admin", tenantId: "platform-tenant", platformRole: "ADMIN", role: "OWNER" });
    m.recordGuarantee.mockRejectedValue(new PaymentGuaranteeTransitionError());

    const response = await POST(request());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "ORDER_NOT_PENDING_APPROVAL" });
  });
});
