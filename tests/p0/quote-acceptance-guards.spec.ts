import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  quote: null as Record<string, unknown> | null,
  existingOrder: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/v2-auth", () => ({
  getActor: vi.fn(async () => ({
    id: "buyer-1",
    tenantId: "tenant-a",
    platformRole: "HOTEL",
    departmentId: null,
    supplierId: null,
  })),
}));
vi.mock("@/lib/auth/rbac", () => ({
  requirePermission: vi.fn(async () => undefined),
  PermissionDeniedError: class PermissionDeniedError extends Error {},
}));
vi.mock("@/lib/auth/financial-access", () => ({
  requireFinancialAccess: vi.fn(async () => undefined),
  FinancialAccessDeniedError: class FinancialAccessDeniedError extends Error {},
}));
vi.mock("@/lib/catalog/resolved-product-evidence", () => ({
  hasResolvedProductEvidence: vi.fn(async () => true),
}));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: vi.fn(async () => "audit-1") }));
vi.mock("@/lib/procurement/network-transaction-ledger", () => ({
  appendNetworkTransactionEvent: vi.fn(async () => undefined),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    procurementQuote: { findFirst: vi.fn(async () => state.quote) },
    order: {
      findFirst: vi.fn(async () => state.existingOrder),
      create: vi.fn(async () => {
        throw new Error("order.create must not run on an idempotent retry");
      }),
    },
    rfqSupplierAccess: { count: vi.fn(async () => 1) },
    hotel: { findFirst: vi.fn(async () => ({ id: "hotel-1" })) },
    product: { findFirst: vi.fn(async () => ({ id: "product-1", sourceKey: "k" })) },
    procurementApprovalPolicy: { findMany: vi.fn(async () => []) },
  },
}));

import { POST as acceptQuote } from "@/app/api/v2/quotes/accept/route";
import {
  acceptanceCostsUsable,
  acceptanceOrderMarker,
  earlySelectionAllowed,
  exceptionReasonValid,
  idempotencyKeyValid,
  sealedWindowOpen,
} from "@/lib/procurement/quote-acceptance";

const rfq = { id: "rfq-1", tenantId: "tenant-a", status: "QUOTED", deletedAt: null, productId: "product-1", responseDeadline: null };

function request(body: unknown) {
  return new Request("http://local/api/v2/quotes/accept", { method: "POST", body: JSON.stringify(body) });
}

beforeEach(() => {
  state.quote = null;
  state.existingOrder = null;
  vi.clearAllMocks();
});

describe("quote acceptance guards", () => {
  it("requires product, delivery, tax and a bounded total", () => {
    const complete = { productCost: 100, deliveryCost: 10, taxCost: 14, totalCost: 124 };
    expect(acceptanceCostsUsable(1, 100, complete)).toBe(true);
    expect(acceptanceCostsUsable(0, 100, complete)).toBe(false);
    expect(acceptanceCostsUsable(1, 0, complete)).toBe(false);
    expect(acceptanceCostsUsable(1, 100, { ...complete, taxCost: null })).toBe(false);
    expect(acceptanceCostsUsable(1, 100, { ...complete, totalCost: 9_000_000_001 })).toBe(false);
  });

  it("treats an open sealed window as blocking and a past deadline as closed", () => {
    expect(sealedWindowOpen(new Date(Date.now() + 60_000))).toBe(true);
    expect(sealedWindowOpen(new Date(Date.now() - 60_000))).toBe(false);
    expect(sealedWindowOpen(null)).toBe(false);
    expect(sealedWindowOpen("not-a-date")).toBe(false);
  });

  it("permits early selection only for a single supplier with a valid reason", () => {
    expect(earlySelectionAllowed(1, "Emergency banquet service")).toBe(true);
    expect(earlySelectionAllowed(2, "Emergency banquet service")).toBe(false);
    expect(earlySelectionAllowed(1, "short")).toBe(false);
    expect(exceptionReasonValid("x".repeat(501))).toBe(false);
  });

  it("validates optional idempotency keys and derives a stable order marker", () => {
    expect(idempotencyKeyValid("accept:quote-1:20261224")).toBe(true);
    expect(idempotencyKeyValid("short")).toBe(false);
    expect(idempotencyKeyValid(null)).toBe(false);
    expect(acceptanceOrderMarker("q1")).toBe("Supplier quote q1");
  });
});

describe("POST /api/v2/quotes/accept retry semantics", () => {
  it("returns the existing order for an already-accepted quote instead of creating a second one", async () => {
    state.quote = { id: "q1", status: "ACCEPTED", tenantId: "tenant-a", supplierId: "supplier-1", rfq };
    state.existingOrder = {
      id: "order-1",
      orderNumber: "HV-1",
      status: "PENDING_APPROVAL",
      supplierId: "supplier-1",
      feeBase: 100,
      appliedFeeRate: 2.5,
      feeAmount: 2.5,
      items: [],
    };
    const res = await acceptQuote(request({ quoteId: "q1", idempotencyKey: "accept:quote-1:20261224" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.idempotent).toBe(true);
    expect(body.order.orderNumber).toBe("HV-1");
    expect(body.order.supplierId).toBeUndefined();
    expect(body.order.feeAmount).toBeUndefined();
  });

  it("rejects a malformed idempotency key before reading the quote", async () => {
    const res = await acceptQuote(request({ quoteId: "q1", idempotencyKey: "short" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("QUOTE_ACCEPT_IDEMPOTENCY_KEY_INVALID");
  });

  it("refuses a quote whose stored costs are incomplete", async () => {
    state.quote = {
      id: "q2",
      status: "SUBMITTED",
      tenantId: "tenant-a",
      supplierId: "supplier-1",
      quantity: 2,
      unitPrice: 50,
      currency: "EGP",
      deliveryFee: null,
      taxAmount: 4,
      validUntil: null,
      rfq: { ...rfq, status: "PENDING" },
    };
    const res = await acceptQuote(request({ quoteId: "q2" }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain("state product, delivery, and tax");
  });
});
