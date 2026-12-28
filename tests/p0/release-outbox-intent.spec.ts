import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  order: vi.fn(),
  permission: vi.fn(),
  transaction: vi.fn(),
  updateMany: vi.fn(),
  audit: vi.fn(),
  ledger: vi.fn(),
  authority: vi.fn(),
  persist: vi.fn(),
  dispatch: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/auth/financial-access", () => ({ FinancialAccessDeniedError: class FinancialAccessDeniedError extends Error {}, requireFinancialAccess: async () => undefined }));
vi.mock("@/lib/auth/v2-authority", () => ({ evaluateV2Authority: m.authority }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/procurement/network-transaction-ledger", () => ({ appendNetworkTransactionEvent: m.ledger }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: vi.fn() }));
vi.mock("@/lib/logistics/eta-compliance", () => ({ classifyEtaCompliance: vi.fn() }));
vi.mock("@/lib/procurement/release-outbox", () => ({
  persistReleaseIntent: m.persist,
  dispatchReleaseIntent: m.dispatch,
}));
const mCredit = vi.hoisted(() => ({
  check: vi.fn(),
  reconcileNote: vi.fn(),
  reserve: vi.fn(),
  release: vi.fn(),
}));
vi.mock("@/lib/accounting/credit-line", () => ({
  reconcileCreditLineAfterCreditNote: mCredit.reconcileNote,
  reserveCredit: mCredit.reserve,
  releaseCredit: mCredit.release,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findFirst: m.order },
    schedule: { count: vi.fn().mockResolvedValue(0) },
    $transaction: m.transaction,
  },
}));

import { PATCH } from "@/app/api/v2/orders/route";

const tx = {
  order: { updateMany: m.updateMany },
  platformCommission: { findUnique: async () => null, create: async () => ({}) },
  creditReservation: { findUnique: vi.fn().mockResolvedValue(null) },
  $executeRaw: vi.fn().mockResolvedValue(1),
};

function patch(status: string) {
  return PATCH(new Request("https://hotelsvendors.com/api/v2/orders", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "order-a", status }),
  }));
}

describe("legacy direct confirmation cannot bypass the recorded funder release", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mCredit.reserve.mockResolvedValue({ reserved: true, usedAfter: 100, limit: 1_000_000 });
    mCredit.release.mockResolvedValue({ released: true, usedAfter: 0 });
    mCredit.check.mockResolvedValue({ allowed: true, state: { limit: 1_000_000, used: 0, available: 1_000_000 } });
    mCredit.reconcileNote.mockResolvedValue({ reconciled: true });
    m.permission.mockResolvedValue(undefined);
    m.audit.mockResolvedValue({});
    m.ledger.mockResolvedValue({});
    m.authority.mockAllowed = undefined;
    m.transaction.mockImplementation((fn: (client: typeof tx) => unknown) => fn(tx));
    m.updateMany.mockResolvedValue({ count: 1 });
    m.persist.mockResolvedValue({ id: "intent-1" });
    m.dispatch.mockResolvedValue(true);
  });

  it("rejects supplier CONFIRMED after the supplier-accepted workflow replaced direct confirmation", async () => {
    m.actor.mockResolvedValue({ id: "supplier-user", tenantId: "supplier-tenant", supplierId: "supplier-a", platformRole: "SUPPLIER", role: "CLERK" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", supplierId: "supplier-a", status: "APPROVED", paymentGuaranteed: true, requesterId: "buyer-1", approvalPolicySnapshot: null, approvals: [] });

    const response = await patch("CONFIRMED");

    expect(response.status).toBe(403);
    expect(m.persist).not.toHaveBeenCalled();
    expect(m.dispatch).not.toHaveBeenCalled();
  });

  it("does not persist or dispatch a release intent on internal PENDING_APPROVAL states", async () => {
    m.actor.mockResolvedValue({ id: "buyer-user", tenantId: "hotel-a", platformRole: "HOTEL", role: "GM" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", hotelId: "hotel-1", supplierId: "supplier-a", status: "PENDING_APPROVAL", paymentGuaranteed: true, requesterId: "buyer-1", subtotal: "100", approvalPolicySnapshot: null, approvals: [] });
    m.authority.mockResolvedValue({ allowed: true });

    const response = await patch("APPROVED");

    expect(response.status).toBe(200);
    expect(m.persist).not.toHaveBeenCalled();
    expect(m.dispatch).not.toHaveBeenCalled();
  });

  it("releases the order commitment inside the rejecting transaction", async () => {
    m.actor.mockResolvedValue({ id: "buyer-user", tenantId: "hotel-a", platformRole: "HOTEL", role: "GM" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", hotelId: "hotel-1", supplierId: "supplier-a", status: "PENDING_APPROVAL", paymentGuaranteed: false, requesterId: "buyer-1", subtotal: "250", approvalPolicySnapshot: null, approvals: [] });
    m.authority.mockResolvedValue({ allowed: true });
    mCredit.release.mockResolvedValue({ released: true, amount: 250, reservationId: "reservation-a" });

    const response = await patch("REJECTED");

    expect(response.status).toBe(200);
    expect(mCredit.release).toHaveBeenCalledWith(tx, expect.objectContaining({
      tenantId: "hotel-a",
      hotelId: "hotel-1",
      orderId: "order-a",
      reason: "REJECTED",
    }));
  });

  it("leaves no dispatchable intent on a rejected legacy confirmation", async () => {
    m.actor.mockResolvedValue({ id: "supplier-user", tenantId: "supplier-tenant", supplierId: "supplier-a", platformRole: "SUPPLIER", role: "CLERK" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", supplierId: "supplier-a", status: "APPROVED", paymentGuaranteed: true, requesterId: "buyer-1", approvalPolicySnapshot: null, approvals: [] });
    m.updateMany.mockResolvedValue({ count: 0 });

    const response = await patch("CONFIRMED");

    expect(response.status).toBe(403);
    expect(m.persist).not.toHaveBeenCalled();
    expect(m.dispatch).not.toHaveBeenCalled();
  });
});
