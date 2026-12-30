import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  grants: vi.fn(),
  rfqs: vi.fn(),
  products: vi.fn(),
  permission: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError: class PermissionDeniedError extends Error {} }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    rfqSupplierAccess: { findMany: m.grants },
    rfqRequest: { findMany: m.rfqs },
    product: { findMany: m.products },
  },
}));

import { GET } from "@/app/api/v2/rfq/route";

describe("supplier RFQ workspace", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({
      id: "supplier-user",
      tenantId: "supplier-tenant",
      platformRole: "SUPPLIER",
      supplierId: "supplier-a",
    });
    m.grants.mockResolvedValue([{ rfqId: "rfq-a" }]);
    m.rfqs.mockResolvedValue([{ id: "rfq-a", productId: "product-a", supplierId: null }]);
    m.products.mockResolvedValue([{ id: "product-a", name: "Bath towel", sku: "BT-100", unitOfMeasure: "piece" }]);
    m.permission.mockResolvedValue(undefined);
  });

  it("returns only granted RFQs with the product details required to quote", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(m.rfqs).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: { in: ["rfq-a"] }, deletedAt: null },
    }));
    expect(m.rfqs.mock.calls[0][0].where).not.toHaveProperty("supplierId");
    expect(m.products).toHaveBeenCalledWith({
      where: { id: { in: ["product-a"] }, supplierId: "supplier-a", deletedAt: null, status: "ACTIVE" },
      select: { id: true, name: true, sku: true, unitOfMeasure: true },
    });
    await expect(response.json()).resolves.toEqual({
      rfqs: [{ id: "rfq-a", productId: "product-a", supplierId: null, product: { id: "product-a", name: "Bath towel", sku: "BT-100", unitOfMeasure: "piece" } }],
    });
  });

  it("filters a directly opened RFQ target through the active supplier-tenant grant", async () => {
    const response = await GET(new Request("https://hotelsvendors.test/api/v2/rfq?rfq=rfq-a"));
    expect(response.status).toBe(200);
    expect(m.grants.mock.calls[0][0].where).toEqual({
      supplierId: "supplier-a",
      supplierTenantId: "supplier-tenant",
      revokedAt: null,
      rfqId: "rfq-a",
    });
    await expect(response.json()).resolves.toMatchObject({ rfqs: [expect.objectContaining({ id: "rfq-a" })] });
  });

  it("returns no RFQ when a foreign target has no matching tenant-bound grant", async () => {
    m.grants.mockResolvedValue([]);
    m.rfqs.mockResolvedValue([]);
    const response = await GET(new Request("https://hotelsvendors.test/api/v2/rfq?rfq=foreign-rfq"));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ rfqs: [] });
    expect(m.grants.mock.calls[0][0].where).toMatchObject({ rfqId: "foreign-rfq", supplierId: "supplier-a", supplierTenantId: "supplier-tenant" });
  });
});
