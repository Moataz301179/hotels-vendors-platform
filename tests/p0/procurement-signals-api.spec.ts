import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ actor: vi.fn(), spendGroupBy: vi.fn() }));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: { spendRecord: { groupBy: m.spendGroupBy } } }));

import { GET } from "@/app/api/v2/intelligence/procurement-signals/route";

describe("procurement signals endpoint", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.spendGroupBy.mockResolvedValue([
      { year: 2025, month: 1, category: "FOOD_BEVERAGE", _sum: { amount: 10_000, orderCount: 3 } },
    ]);
  });

  it("scopes HOTEL signals to the tenant and hotel", async () => {
    m.actor.mockResolvedValue({ tenantId: "tenant-1", hotelId: "hotel-a", platformRole: "HOTEL" });
    const payload = await (await GET()).json();
    expect(payload.summary.categoriesConsidered).toBe(1);
    m.spendGroupBy.mock.calls.forEach(([args]) => {
      expect(args.where.tenantId).toBe("tenant-1");
      expect(args.where.hotelId).toBe("hotel-a");
    });
  });

  it("refuses non-HOTEL roles", async () => {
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
