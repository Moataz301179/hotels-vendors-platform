import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  orderFindMany: vi.fn(),
  orderItemFindMany: vi.fn(),
  productFindMany: vi.fn(),
  productCount: vi.fn(),
  journalEntryFindMany: vi.fn(),
  assignmentFindMany: vi.fn(),
  orderFindUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: {
  order: { findMany: m.orderFindMany, findUnique: m.orderFindUnique },
  orderItem: { findMany: m.orderItemFindMany },
  product: { findMany: m.productFindMany, count: m.productCount },
  journalEntry: { findMany: m.journalEntryFindMany },
  orderFunderAssignment: { findMany: m.assignmentFindMany },
} }));

import { buildSolverBriefs } from "@/lib/procurement/solver-surface";

const verifiedProduct = {
  id: "p-1", sku: "SKU-1", name: "Tomato", category: "F_AND_B",
  supplier: { id: "supplier-a", isVerified: true, status: "ACTIVE", deletedAt: null },
  source: "MANUAL", stockQuantity: 20, reorderPoint: 10, avgDailyUsage: 4,
};
const scrapedProduct = {
  id: "p-2", sku: "SKU-2", name: "Linen", category: "CONSUMABLES",
  supplier: { id: "supplier-b", isVerified: true, status: "ACTIVE", deletedAt: null },
  source: "FIXTURE", stockQuantity: 5, reorderPoint: 10, avgDailyUsage: 2,
};

describe("solver surface", () => {
  beforeEach(() => vi.resetAllMocks());

  it("builds one brief per order and ranks VERIFIED above scraped/fixture", async () => {
    m.orderFindMany.mockResolvedValue([{ id: "o-1", orderNumber: "HV-1001", status: "APPROVED", createdAt: new Date() }]);
    m.orderItemFindMany.mockResolvedValue([{ productId: "p-1" }, { productId: "p-2" }]);
    m.productFindMany.mockResolvedValue([scrapedProduct, verifiedProduct]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    const result = await buildSolverBriefs({ tenantId: "tenant-a" });
    expect(result.briefs).toHaveLength(1);
    expect(result.briefs[0]).toMatchObject({
      orderReference: "HV-1001", orderStatus: "APPROVED", supplierRank: "VERIFIED",
    });
    expect(result.briefs[0].suggestedNext).toMatch(/allocated RFQ/i);
  });

  it("recommends verification before awarding when no verified supplier backs the match", async () => {
    m.orderFindMany.mockResolvedValue([{ id: "o-1", orderNumber: "HV-1001", status: "APPROVED", createdAt: new Date() }]);
    m.orderItemFindMany.mockResolvedValue([{ productId: "p-2" }]);
    m.productFindMany.mockResolvedValue([scrapedProduct]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    const result = await buildSolverBriefs({ tenantId: "tenant-a" });
    expect(result.briefs[0].supplierRank).not.toBe("VERIFIED");
    expect(result.briefs[0].suggestedNext).toMatch(/verify a supplier record|never bindable/i);
  });

  it("escalates a funder assignment whose 24h decision window has lapsed using the scoped order relation", async () => {
    m.orderFindMany.mockResolvedValue([]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    m.assignmentFindMany.mockResolvedValue([{ id: "f-1", selectedAt: new Date(Date.now() - 30 * 3600_000), orderId: "o-9", order: { orderNumber: "HV-2002" } }]);
    const result = await buildSolverBriefs({ tenantId: "tenant-a" });
    expect(result.briefs[0].orderStatus).toBe("AWAITING_FUNDER_DECISION");
    expect(result.briefs[0].orderReference).toBe("HV-2002");
    expect(result.briefs[0].suggestedNext).toMatch(/24h window has lapsed/i);
    // The order reference must come from the scoped relation, never an unscoped findUnique.
    expect(m.orderFindUnique).not.toHaveBeenCalled();
    expect(m.assignmentFindMany.mock.calls[0][0].select.order.select.orderNumber).toBe(true);
  });

  it("reports unavailable reasons instead of guessing when products are unpriced", async () => {
    m.orderFindMany.mockResolvedValue([]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(7);
    const result = await buildSolverBriefs({ tenantId: "tenant-a" });
    expect(result.briefs).toHaveLength(0);
    expect(result.unavailableReasons[0]).toMatch(/7 live products are missing a unit price/);
  });

  it("surfaces the latest wastage entry so the user sees what the ledger carries", async () => {
    m.orderFindMany.mockResolvedValue([]);
    m.journalEntryFindMany.mockResolvedValue([{ id: "je-1", description: "Wastage EXPIRED · 3 units · FOOD", createdAt: new Date() }]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    const result = await buildSolverBriefs({ tenantId: "tenant-a" });
    expect(result.briefs[0]).toMatchObject({ orderReference: "Wastage journal", orderStatus: "POSTED" });
    expect(result.briefs[0].brief).toMatch(/Wastage EXPIRED/i);
  });

  it("applies the property filter to every contributing query when a hotelId is supplied", async () => {
    m.orderFindMany.mockResolvedValue([{ id: "o-1", orderNumber: "HV-A-1", status: "APPROVED", createdAt: new Date() }]);
    m.orderItemFindMany.mockResolvedValue([{ productId: "p-1" }]);
    m.productFindMany.mockResolvedValue([verifiedProduct]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    const result = await buildSolverBriefs({ tenantId: "tenant-a", hotelId: "hotel-a" });
    expect(result.hotelId).toBe("hotel-a");
    expect(result.scope).toBe("PROPERTY");
    expect(m.orderFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null });
    expect(m.journalEntryFindMany.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-a", sourceType: "WASTAGE" });
    expect(m.assignmentFindMany.mock.calls[0][0].where).toMatchObject({
      tenantId: "tenant-a",
      status: "PENDING",
      order: { tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null },
    });
    expect(m.productCount.mock.calls[0][0].where).toMatchObject({
      tenantId: "tenant-a",
      orderItems: { some: { deletedAt: null, order: { tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null } } },
    });
    // The per-order item lookup is property-filtered too.
    expect(m.orderItemFindMany.mock.calls[0][0].where.order).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-a", deletedAt: null });
  });

  it("leaves the hotel filter off only for a tenant-wide actor", async () => {
    m.orderFindMany.mockResolvedValue([]);
    m.journalEntryFindMany.mockResolvedValue([]);
    m.assignmentFindMany.mockResolvedValue([]);
    m.productCount.mockResolvedValue(0);
    const result = await buildSolverBriefs({ tenantId: "tenant-a", hotelId: null });
    expect(result.hotelId).toBeNull();
    expect(result.scope).toBe("TENANT");
    expect(m.orderFindMany.mock.calls[0][0].where).toEqual({ tenantId: "tenant-a", deletedAt: null });
    expect(m.journalEntryFindMany.mock.calls[0][0].where).toEqual({ tenantId: "tenant-a", sourceType: "WASTAGE", deletedAt: null });
    expect(m.assignmentFindMany.mock.calls[0][0].where).toEqual({
      tenantId: "tenant-a",
      status: "PENDING",
      order: { tenantId: "tenant-a", deletedAt: null },
    });
    expect(m.productCount.mock.calls[0][0].where.orderItems).toBeUndefined();
  });
});
