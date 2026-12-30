import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  hotelFindFirst: vi.fn(),
  hotelFindMany: vi.fn(),
  managedTenants: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { hotel: { findFirst: m.hotelFindFirst, findMany: m.hotelFindMany } } }));
vi.mock("@/lib/admin/managed-hotel-tenants", () => ({ managedHotelTenants: m.managedTenants }));

import { listSwitchableProperties } from "@/lib/hotel/properties";

const hotelA = { id: "h-1", name: "Hurghada Resort", city: "Hurghada", roomCount: 200, tier: "CORE", status: "ACTIVE" };
const hotelB = { id: "h-2", name: "Sharm Retreat", city: "Sharm El-Sheikh", roomCount: 150, tier: "PREMIER", status: "ACTIVE" };
const portfolioActor = { platformRole: "HOTEL", role: "OWNER", hotelId: null, tenantId: "tenant-a", supplierId: null, factoringCompanyId: null };

describe("property switcher", () => {
  beforeEach(() => vi.resetAllMocks());

  it("returns a single-property actor its one property, never a picker", async () => {
    m.hotelFindFirst.mockResolvedValue(hotelA);
    const context = await listSwitchableProperties({ ...portfolioActor, hotelId: "h-1" });
    expect(context.properties).toHaveLength(1);
    expect(context.switchable).toBe(false);
    expect(context.activeHotelId).toBe("h-1");
    expect(m.hotelFindMany).not.toHaveBeenCalled();
  });

  it("gives a portfolio actor a switchable list scoped to its tenant only", async () => {
    m.hotelFindMany.mockResolvedValue([hotelA, hotelB]);
    const context = await listSwitchableProperties(portfolioActor);
    expect(context.properties).toHaveLength(2);
    expect(context.switchable).toBe(true);
    expect(m.hotelFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", deletedAt: null });
  });

  it("denies unbound staff without explicit portfolio authority", async () => {
    const context = await listSwitchableProperties({ ...portfolioActor, role: "CLERK" });
    expect(context.properties).toEqual([]);
    expect(m.hotelFindMany).not.toHaveBeenCalled();
  });

  it("scopes a single-property actor inside its own tenant so tenant isolation cannot be bypassed", async () => {
    m.hotelFindFirst.mockResolvedValue(null);
    const context = await listSwitchableProperties({ ...portfolioActor, hotelId: "h-1", tenantId: "tenant-b" });
    expect(m.hotelFindFirst.mock.calls[0][0].where).toMatchObject({ id: "h-1", tenantId: "tenant-b", deletedAt: null });
    expect(context.properties).toEqual([]);
    expect(context.switchable).toBe(false);
  });

  it("returns never-switchable for a carrier or funder role", async () => {
    const result = await listSwitchableProperties({ platformRole: "SHIPPING", hotelId: null, tenantId: "tenant-a", supplierId: null, factoringCompanyId: null });
    expect(result.properties).toEqual([]);
    expect(result.switchable).toBe(false);
    expect(m.hotelFindFirst).not.toHaveBeenCalled();
    expect(m.hotelFindMany).not.toHaveBeenCalled();
  });
});
