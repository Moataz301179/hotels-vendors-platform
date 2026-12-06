import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ transaction: vi.fn(), findUnique: vi.fn() }));

vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: m.transaction } }));
vi.mock("@/lib/eta/clearance", () => ({ etaClearanceBypassActive: vi.fn(() => false) }));
vi.mock("@/lib/eta/clearance-stamp", () => ({ stampEtaClearanceBypass: vi.fn() }));

import { atomicStatusUpdate } from "@/lib/auth/state-machine";

const tx = { order: { findUnique: m.findUnique } };

describe("order payment guarantee gate", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.transaction.mockImplementation((fn: (arg: unknown) => unknown) => fn(tx));
  });

  it("refuses SUPPLIER_ACCEPTED to CONFIRMED while the order carries no payment guarantee", async () => {
    m.findUnique.mockResolvedValue({ id: "order-a", status: "SUPPLIER_ACCEPTED", paymentGuaranteed: false });

    const result = await atomicStatusUpdate("order-a", "CONFIRMED", "actor-1", "hotel-a");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Transition SUPPLIER_ACCEPTED → CONFIRMED requires payment guarantee");
  });
});
