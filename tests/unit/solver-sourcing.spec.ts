import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@prisma/client";

const m = vi.hoisted(() => ({
  product: { findFirst: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: m }));

import { sourceProduct, sourcePropertyPlan } from "@/lib/procurement/solver/sourcing";

const product = {
  id: "prod-rice",
  name: "Jasmine rice 5kg",
  unitPrice: new Prisma.Decimal(12),
  currency: "EGP",
  supplierId: "supplier-a",
  leadTimeDays: 2,
  minOrderQty: 1,
  status: "ACTIVE",
  deletedAt: null,
  supplier: {
    id: "supplier-a",
    name: "Verified Supplier",
    taxId: "TAX-123",
    status: "ACTIVE",
    isVerified: true,
    deletedAt: null,
    tenantId: "tenant-1",
  },
};

const actor = {
  tenantId: "tenant-1",
};

beforeEach(() => {
  vi.resetAllMocks();
  m.product.findFirst.mockResolvedValue(product);
});

describe("solver supplier sourcing", () => {
  it("returns MISSING_INPUTS when order quantity is missing", async () => {
    const result = await sourceProduct("prod-rice", null, new Date("2026-12-31"));

    expect(result.status).toBe("MISSING_INPUTS");
    expect(result.reason).toBe("order quantity is missing or zero");
  });

  it("returns SOURCED when product has a verified active supplier within lead time", async () => {
    const result = await sourceProduct("prod-rice", new Prisma.Decimal(5), new Date("2027-01-10"));

    expect(result.status).toBe("SOURCED");
    expect(result.supplier.supplierId).toBe("supplier-a");
    expect(result.supplier.supplierName).toBe("Verified Supplier");
    expect(result.supplier.isVerified).toBe(true);
    expect(result.orderQuantity).toEqual(new Prisma.Decimal(5));
  });

  it("returns NOT_VERIFIED when supplier is not verified", async () => {
    m.product.findFirst.mockResolvedValue({
      ...product,
      supplier: { ...product.supplier, isVerified: false },
    });

    const result = await sourceProduct("prod-rice", new Prisma.Decimal(5), new Date("2027-01-10"));

    expect(result.status).toBe("NOT_VERIFIED");
    expect(result.reason).toContain("not verified");
  });

  it("returns NOT_ACTIVE when supplier status is not ACTIVE", async () => {
    m.product.findFirst.mockResolvedValue({
      ...product,
      supplier: { ...product.supplier, status: "SUSPENDED" },
    });

    const result = await sourceProduct("prod-rice", new Prisma.Decimal(5), new Date("2027-01-10"));

    expect(result.status).toBe("NOT_ACTIVE");
    expect(result.reason).toContain("is not active");
  });

  it("returns LEAD_TIME_EXCEEDED when lead time exceeds available window", async () => {
    m.product.findFirst.mockResolvedValue({
      ...product,
      leadTimeDays: 10,
    });

    const result = await sourceProduct("prod-rice", new Prisma.Decimal(5), new Date("2026-12-03"));

    expect(result.status).toBe("LEAD_TIME_EXCEEDED");
    expect(result.reason).toContain("lead time");
  });

  it("returns QUANTITY_BELOW_MINIMUM when order quantity is below minOrderQty", async () => {
    const result = await sourceProduct("prod-rice", new Prisma.Decimal("0.5"), new Date("2027-01-10"));

    expect(result.status).toBe("QUANTITY_BELOW_MINIMUM");
    expect(result.reason).toContain("below minimum");
  });

  it("returns NO_SUPPLIER when product has no supplier", async () => {
    m.product.findFirst.mockResolvedValue({
      ...product,
      supplier: null,
    });

    const result = await sourceProduct("prod-rice", new Prisma.Decimal(5), new Date("2027-01-10"));

    expect(result.status).toBe("NO_SUPPLIER");
    expect(result.reason).toBe("product has no supplier");
  });

  it("returns MISSING_INPUTS when product is not found", async () => {
    m.product.findFirst.mockResolvedValue(null);

    const result = await sourceProduct("prod-nonexistent", new Prisma.Decimal(5), new Date("2026-12-05"));

    expect(result.status).toBe("MISSING_INPUTS");
    expect(result.reason).toBe("product not found");
  });

  it("sources all requirement lines in a property plan", async () => {
    m.product.findFirst.mockImplementation((args: { where?: { id?: string | null } }) => {
      if (args?.where?.id === "prod-nonexistent") {
        return Promise.resolve({ ...product, id: "prod-nonexistent", supplier: null });
      }
      return Promise.resolve(product);
    });

    const rows = [
      { productId: "prod-rice", product: "Jasmine rice 5kg", orderQuantity: "5", date: "2027-01-10" },
      { productId: "prod-nonexistent", product: "Missing Product", orderQuantity: "3", date: "2027-01-10" },
    ];

    const result = await sourcePropertyPlan(actor, rows);

    expect(result.summary.total).toBe(2);
    expect(result.summary.sourced).toBe(1);
    expect(result.summary.noSupplier).toBe(1);
    expect(result.results[0].result.status).toBe("SOURCED");
    expect(result.results[1].result.status).toBe("NO_SUPPLIER");
  });
});
