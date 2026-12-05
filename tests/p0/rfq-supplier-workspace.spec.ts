import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  grants: vi.fn(),
  rfqs: vi.fn(),
  products: vi.fn(),
  productFind: vi.fn(),
  stockFind: vi.fn(),
  permission: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/auth/rbac", () => ({ requirePermission: m.permission, PermissionDeniedError: class PermissionDeniedError extends Error {} }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    rfqSupplierAccess: { findMany: m.grants },
    rfqRequest: { findMany: m.rfqs },
    product: { findMany: m.products, findFirst: m.productFind },
    supplierStock: { findFirst: m.stockFind },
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
    m.productFind.mockResolvedValue({ sku: "BT-100" });
    m.stockFind.mockResolvedValue(null);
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
      rfqs: [{ id: "rfq-a", productId: "product-a", supplierId: null, product: { id: "product-a", name: "Bath towel", sku: "BT-100", unitOfMeasure: "piece" }, stock: null }],
    });
  });
});
