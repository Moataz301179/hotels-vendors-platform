import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  order: vi.fn(),
  invoice: vi.fn(),
  permission: vi.fn(),
  authority: vi.fn(),
  transaction: vi.fn(),
  updateMany: vi.fn(),
  audit: vi.fn(),
  ledger: vi.fn(),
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
}));
vi.mock("@/lib/accounting/credit-line", () => ({
  reconcileCreditLineAfterCreditNote: mCredit.reconcileNote,
  reserveCredit: mCredit.reserve,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findFirst: m.order },
    schedule: { count: vi.fn().mockResolvedValue(0) },
    $transaction: m.transaction,
  },
}));

import { PATCH } from "@/app/api/v2/orders/route";

// Audit W1: the gate runs on the transaction client, so invoice/credit lookups
// live on the tx object now.
const tx = {
  order: { updateMany: m.updateMany },
  invoice: { findFirst: m.invoice },
  creditReservation: { findUnique: vi.fn().mockResolvedValue(null) },
  $executeRaw: vi.fn().mockResolvedValue(1),
};
const futureDelivery = new Date(Date.now() + 86_400_000).toISOString();

function patch(status: string) {
  return PATCH(new Request("https://hotelsvendors.com/api/v2/orders", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "order-a", status, estimatedDelivery: futureDelivery }),
  }));
}

describe("order ETA clearance gate (UX-004 / QA-003 / state-machine gates)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.permission.mockResolvedValue(undefined);
    m.authority.mockResolvedValue({ allowed: true });
    m.audit.mockResolvedValue({});
    m.ledger.mockResolvedValue({});
    m.transaction.mockImplementation((fn: (client: typeof tx) => unknown) => fn(tx));
    m.updateMany.mockResolvedValue({ count: 1 });
    m.actor.mockResolvedValue({ id: "supplier-user", tenantId: "supplier-tenant", supplierId: "supplier-a", platformRole: "SUPPLIER", role: "CLERK" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", hotelId: "hotel-1", supplierId: "supplier-a", status: "CONFIRMED", paymentGuaranteed: true, requesterId: "buyer-1", subtotal: "100", approvalPolicySnapshot: null, approvals: [] });
    mCredit.reserve.mockResolvedValue({ reserved: true, usedAfter: 100, limit: 1_000_000 });
    mCredit.check.mockResolvedValue({ allowed: true, state: { limit: 1_000_000, used: 0, available: 1_000_000 } });
    mCredit.reconcileNote.mockResolvedValue({ reconciled: true });
  });

  it("blocks dispatch without an ETA-accepted signed invoice", async () => {
    m.invoice.mockResolvedValue(null);

    const response = await patch("IN_TRANSIT");

    expect(response.status).toBe(409);
    const body = await response.json(); expect(body.error).toBe("ETA_CLEARANCE_REQUIRED");
    // Audit W1: the gate runs inside the caller's transaction now — the
    // contract is that the conditional status write never executes.
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("scopes the ETA clearance lookup to the order and tenant", async () => {
    m.invoice.mockResolvedValue(null);
    await patch("IN_TRANSIT");
    expect(m.invoice.mock.calls[0][0].where).toMatchObject({
      orderId: "order-a",
      tenantId: "hotel-a",
      etaStatus: "ACCEPTED",
      deletedAt: null,
    });
  });

  it("allows dispatch once an ETA-accepted signed invoice exists", async () => {
    m.invoice.mockResolvedValue({ id: "invoice-1" });

    const response = await patch("IN_TRANSIT");

    expect(response.status).toBe(200);
    expect(m.transaction).toHaveBeenCalledTimes(1);
  });

  it("passes the caller transaction into credit reservation instead of using a global client", async () => {
    m.actor.mockResolvedValue({ id: "hotel-user", tenantId: "hotel-a", platformRole: "HOTEL", role: "GM" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", hotelId: "hotel-1", supplierId: "supplier-a", status: "PENDING_APPROVAL", paymentGuaranteed: false, requesterId: "buyer-1", subtotal: "250", approvalPolicySnapshot: null, approvals: [] });

    const response = await patch("APPROVED");

    expect(response.status).toBe(200);
    expect(mCredit.reserve).toHaveBeenCalledWith(tx, expect.objectContaining({
      tenantId: "hotel-a",
      hotelId: "hotel-1",
      orderId: "order-a",
      amount: 250,
    }));
  });
});
