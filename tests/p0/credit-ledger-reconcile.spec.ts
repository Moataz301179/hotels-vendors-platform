import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  hotelFindUnique: vi.fn(),
  hotelFindMany: vi.fn(),
  creditGroupBy: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  hotel: { findUnique: m.hotelFindUnique, findMany: m.hotelFindMany },
  creditTransaction: { groupBy: m.creditGroupBy },
} }));

import { GET } from "@/app/api/v2/finance/credit-ledger/route";

describe("credit ledger reconciliation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.creditGroupBy.mockResolvedValue([
      { type: "CREDIT_DRAW", _sum: { amount: 120000 } },
      { type: "FACTORING_ADVANCE", _sum: { amount: 30000 } },
      { type: "CREDIT_REPAY", _sum: { amount: 50000 } },
    ]);
  });

  it("isolates HOTEL scope to its own hotel ledger only", async () => {
    m.actor.mockResolvedValue({ tenantId: "tenant-1", hotelId: "hotel-a", platformRole: "HOTEL" });
    m.hotelFindUnique.mockResolvedValue({ creditUsed: null, deletedAt: null });

    const payload = await (await GET()).json();
    expect(payload.entries).toHaveLength(1);
    expect(payload.entries[0]).toMatchObject({ hotelId: "hotel-a", computedCreditUsed: 100000, storedCreditUsed: null, drift: null });
    m.creditGroupBy.mock.calls.forEach(([args]) => {
      expect(args.where.hotelId).toBe("hotel-a");
      expect(args.where.tenantId).toBeUndefined();
    });
  });

  it("reports drift when stored creditUsed disagrees with the ledger", async () => {
    m.actor.mockResolvedValue({ tenantId: "tenant-1", hotelId: "hotel-a", platformRole: "HOTEL" });
    m.hotelFindUnique.mockResolvedValue({ creditUsed: "250000", deletedAt: null });

    const payload = await (await GET()).json();
    expect(payload.entries[0]).toMatchObject({ storedCreditUsed: 250000, computedCreditUsed: 100000, drift: 150000 });
  });

  it("gives ADMIN the tenant-wide reconcile view", async () => {
    m.actor.mockResolvedValue({ tenantId: "tenant-1", platformRole: "ADMIN" });
    m.hotelFindMany.mockResolvedValue([{ id: "hotel-a" }, { id: "hotel-b" }]);
    m.hotelFindUnique.mockResolvedValue({ creditUsed: null, deletedAt: null });

    const payload = await (await GET()).json();
    expect(payload.entries).toHaveLength(2);
    m.hotelFindMany.mock.calls.forEach(([args]) => {
      expect(args.where.tenantId).toBe("tenant-1");
      expect(args.where.deletedAt).toBeNull();
    });
  });

  it("refuses SUPPLIER with 403", async () => {
    m.actor.mockResolvedValue({ tenantId: "sup-1", platformRole: "SUPPLIER", supplierId: "s1" });
    const response = await GET();
    expect(response.status).toBe(403);
  });

  it("refuses unauthenticated callers", async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
  });
});
