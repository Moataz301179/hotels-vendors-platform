import { beforeEach, describe, expect, it, vi } from "vitest";

const PermissionDeniedError = vi.hoisted(() => class PermissionDeniedError extends Error {});
const m = vi.hoisted(() => ({
  actor: vi.fn(),
  order: vi.fn(),
  invoice: vi.fn(),
  permission: vi.fn(),
  transaction: vi.fn(),
  updateMany: vi.fn(),
  audit: vi.fn(),
  ledger: vi.fn(),
  persist: vi.fn(),
  dispatch: vi.fn(),
  orderActions: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError }));
vi.mock("@/lib/auth/v2-authority", () => ({ evaluateV2Authority: vi.fn() }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/procurement/network-transaction-ledger", () => ({ appendNetworkTransactionEvent: m.ledger }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: vi.fn() }));
vi.mock("@/lib/logistics/eta-compliance", () => ({ classifyEtaCompliance: vi.fn() }));
vi.mock("@/lib/v2-order-actions", () => ({ orderActions: m.orderActions }));
vi.mock("@/lib/procurement/release-outbox", () => ({
  persistReleaseIntent: m.persist,
  dispatchReleaseIntent: m.dispatch,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findFirst: m.order },
    invoice: { findFirst: m.invoice },
    creditLine: { findFirst: vi.fn().mockResolvedValue(null) },
    $transaction: m.transaction,
  },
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

import { PATCH } from "@/app/api/v2/orders/route";

// Audit W1: the gate runs on the transaction client, so the invoice lookup
// lives on the tx object now.
const tx = {
  order: { updateMany: m.updateMany },
  invoice: { findFirst: m.invoice },
  creditLine: { findFirst: vi.fn().mockResolvedValue(null) },
  creditReservation: {
    findUnique: vi.fn().mockResolvedValue(null),
    aggregate: vi.fn().mockResolvedValue({ _sum: { amount: null, releasedAmount: null } }),
  },
  creditLine: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null) },
  $executeRaw: vi.fn().mockResolvedValue(1),
};

function patch(status: string, body: Record<string, unknown> = {}) {
  return PATCH(new Request("https://hotelsvendors.com/api/v2/orders", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "order-a", status, ...body }),
  }));
}

describe("order G10 payment-guarantee guard (defence in depth)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.permission.mockResolvedValue(undefined);
    m.audit.mockResolvedValue({});
    m.ledger.mockResolvedValue({});
    m.transaction.mockImplementation((fn: (client: typeof tx) => unknown) => fn(tx));
    m.updateMany.mockResolvedValue({ count: 1 });
    m.persist.mockResolvedValue({ id: "intent-1" });
    m.orderActions.mockReturnValue(["CONFIRMED"]); // isolate the guard from action-policy changes
    m.actor.mockResolvedValue({ id: "hotel-user", tenantId: "hotel-a", supplierId: null, platformRole: "HOTEL", role: "GM" });
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", supplierId: "supplier-a", status: "APPROVED", paymentGuaranteed: false, requesterId: "buyer-1", approvalPolicySnapshot: null, approvals: [] });
    m.invoice.mockResolvedValue({ id: "invoice-1" });
    mCredit.reserve.mockResolvedValue({ reserved: true, usedAfter: 100, limit: 1_000_000 });
    mCredit.check.mockResolvedValue({ allowed: true, state: { limit: 1000, used: 0, available: 1000 } });
    mCredit.reconcileNote.mockResolvedValue({ reconciled: true });
  });

  it("pre-check rejects a money-bearing transition when no guarantee is recorded", async () => {
    const response = await patch("CONFIRMED");
    expect(response.status).toBe(409);
    // Package 1: the gate returns {error, detail} — the code name is the contract.
    const body = await response.json();
    expect(body.error).toBe("PAYMENT_GUARANTEE_REQUIRED");
    // Audit W1: the gate now runs inside the caller's transaction — the
    // contract is that the conditional status write never executes.
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("conditional write carries the guarantee guard so concurrent revocation cannot slip through", async () => {
    m.order.mockResolvedValue({ id: "order-a", tenantId: "hotel-a", supplierId: "supplier-a", status: "APPROVED", paymentGuaranteed: true, requesterId: "buyer-1", hotelId: "hotel-1", approvalPolicySnapshot: null, approvals: [], subtotal: "100", requesterId: "buyer-1" });
    m.updateMany.mockResolvedValue({ count: 0 });

    const response = await patch("CONFIRMED");

    expect(response.status).toBe(409);
    // Package 1: orderStatusWriteGuard must include paymentGuaranteed in the
    // where predicate so a concurrent guarantee revocation blocks this write.
    expect(m.updateMany).toHaveBeenCalled();
    const where = m.updateMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ id: "order-a", status: "APPROVED", paymentGuaranteed: true });
  });
});
