import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  getActor: vi.fn(),
  orderFindMany: vi.fn(),
  orderItemFindMany: vi.fn(),
  productFindMany: vi.fn(),
  productCount: vi.fn(),
  journalEntryFindMany: vi.fn(),
  assignmentFindMany: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.getActor }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findMany: m.orderFindMany },
    orderItem: { findMany: m.orderItemFindMany },
    product: { findMany: m.productFindMany, count: m.productCount },
    journalEntry: { findMany: m.journalEntryFindMany },
    orderFunderAssignment: { findMany: m.assignmentFindMany },
  },
}));

import { GET } from "@/app/api/v2/intelligence/solver/route";

function resetQueries() {
  m.orderFindMany.mockResolvedValue([]);
  m.orderItemFindMany.mockResolvedValue([]);
  m.productFindMany.mockResolvedValue([]);
  m.productCount.mockResolvedValue(0);
  m.journalEntryFindMany.mockResolvedValue([]);
  m.assignmentFindMany.mockResolvedValue([]);
}

const propertyQueries = () => ({
  orders: m.orderFindMany.mock.calls[0]?.[0]?.where,
  wastage: m.journalEntryFindMany.mock.calls[0]?.[0]?.where,
  assignments: m.assignmentFindMany.mock.calls[0]?.[0]?.where,
  unpriced: m.productCount.mock.calls[0]?.[0]?.where,
});

describe("GET /api/v2/intelligence/solver property scope", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    resetQueries();
  });

  it("passes the actor's bound hotelId into every brief query", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", role: "GM", hotelId: "hotel-a" });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ hotelId: "hotel-a", scope: "PROPERTY" });
    expect(body.briefs).toEqual([]);
    expect(propertyQueries()).toEqual({
      orders: expect.objectContaining({ tenantId: "tenant-a", hotelId: "hotel-a" }),
      wastage: expect.objectContaining({ tenantId: "tenant-a", hotelId: "hotel-a" }),
      assignments: expect.objectContaining({
        tenantId: "tenant-a",
        order: expect.objectContaining({ tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null }),
      }),
      unpriced: expect.objectContaining({
        tenantId: "tenant-a",
        orderItems: { some: { deletedAt: null, order: { tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null } } },
      }),
    });
  });

  it("keeps ADMIN tenant-wide (no hotel filter)", async () => {
    m.getActor.mockResolvedValue({ id: "u2", tenantId: "platform", platformRole: "ADMIN", role: "OWNER", hotelId: null });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ hotelId: null, scope: "TENANT" });
    expect(propertyQueries().orders).toEqual({ tenantId: "platform", deletedAt: null });
    expect(propertyQueries().wastage).toEqual(expect.objectContaining({ tenantId: "platform", sourceType: "WASTAGE" }));
    expect(propertyQueries().wastage.hotelId).toBeUndefined();
    expect(propertyQueries().assignments.order.hotelId).toBeUndefined();
    expect(propertyQueries().unpriced).toEqual(expect.objectContaining({ tenantId: "platform" }));
    expect(propertyQueries().unpriced.orderItems).toBeUndefined();
  });

  it("allows an OWNER with no hotel binding tenant-wide access (explicit multi-property role)", async () => {
    m.getActor.mockResolvedValue({ id: "u3", tenantId: "tenant-a", platformRole: "HOTEL", role: "OWNER", hotelId: null });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ hotelId: null, scope: "TENANT" });
    expect(propertyQueries().orders).toEqual({ tenantId: "tenant-a", deletedAt: null });
  });

  it("refuses a hotel role with no property binding instead of returning tenant-wide briefs", async () => {
    m.getActor.mockResolvedValue({ id: "u4", tenantId: "tenant-a", platformRole: "HOTEL", role: "GM", hotelId: null });
    const response = await GET();
    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toBe("SOLVER_PROPERTY_SCOPE_REQUIRED");
    expect(m.orderFindMany).not.toHaveBeenCalled();
    expect(m.journalEntryFindMany).not.toHaveBeenCalled();
    expect(m.assignmentFindMany).not.toHaveBeenCalled();
    expect(m.productCount).not.toHaveBeenCalled();
  });

  it("refuses unauthenticated and non-HOTEL/ADMIN actors", async () => {
    m.getActor.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    m.getActor.mockResolvedValue({ id: "u5", tenantId: "tenant-a", platformRole: "SUPPLIER", role: "OWNER", hotelId: null });
    const supplier = await GET();
    expect(supplier.status).toBe(403);
    expect((await supplier.json()).error).toBe("SOLVER_ROLE_REQUIRED");
    expect(m.orderFindMany).not.toHaveBeenCalled();
  });

  it("marks the brief response private and non-cacheable", async () => {
    m.getActor.mockResolvedValue({ id: "u1", tenantId: "tenant-a", platformRole: "HOTEL", role: "GM", hotelId: "hotel-a" });
    const response = await GET();
    expect(response.headers.get("Cache-Control")).toContain("private");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
  });
});
