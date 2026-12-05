import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ audit: vi.fn() }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));

import { reduceStockForOrder, restoreStockForOrder, stockForProduct } from "@/lib/procurement/stock-link";

const db = (over: Record<string, unknown> = {}) => ({
  product: { findFirst: vi.fn().mockResolvedValue({ sku: "SKU-1" }) },
  supplierStock: {
    findFirst: vi.fn().mockResolvedValue({ id: "stock-1", quantity: 10, creditPrice: 120, cashPrice: 100 }),
    updateMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  auditLog: { findMany: vi.fn().mockResolvedValue([]) },
  ...over,
});

const order = { id: "order-1", tenantId: "tenant-1", actorId: "user-1", actorRole: "HOTEL" };

describe("stock for a catalogue product", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns nothing when the request has no product", async () => {
    const d = db();
    await expect(stockForProduct(d, { supplierId: "sup-1", productId: null })).resolves.toBeNull();
    expect(d.product.findFirst).not.toHaveBeenCalled();
  });

  it("returns nothing when the product carries no sku", async () => {
    const d = db({ product: { findFirst: vi.fn().mockResolvedValue({ sku: null }) } });
    await expect(stockForProduct(d, { supplierId: "sup-1", productId: "prod-1" })).resolves.toBeNull();
  });

  it("returns nothing when the supplier recorded no matching stock row", async () => {
    const d = db();
    d.supplierStock.findFirst.mockResolvedValue(null);
    await expect(stockForProduct(d, { supplierId: "sup-1", productId: "prod-1" })).resolves.toBeNull();
    expect(d.supplierStock.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { supplierId: "sup-1", sku: "SKU-1", deletedAt: null }, orderBy: { capturedAt: "desc" } }));
  });

  it("matches the supplier's latest stock row by sku and returns plain numbers", async () => {
    const d = db();
    await expect(stockForProduct(d, { supplierId: "sup-1", productId: "prod-1" })).resolves.toEqual({ id: "stock-1", quantity: 10, creditPrice: 120, cashPrice: 100 });
  });
});

describe("reducing stock when a hotel accepts a response", () => {
  beforeEach(() => vi.clearAllMocks());

  it("never touches stock a supplier has not recorded", async () => {
    const d = db();
    d.supplierStock.findFirst.mockResolvedValue(null);
    await expect(reduceStockForOrder(d, { ...order, supplierId: "sup-1", productId: "prod-1", quantity: 5 })).resolves.toBe("none");
    expect(d.supplierStock.updateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("takes the quantity off the matching row with a guarded update and audits it", async () => {
    const d = db();
    await expect(reduceStockForOrder(d, { ...order, supplierId: "sup-1", productId: "prod-1", quantity: 5 })).resolves.toBe("reduced");
    expect(d.supplierStock.updateMany).toHaveBeenCalledWith({ where: { id: "stock-1", quantity: { gte: 5 } }, data: { quantity: { decrement: 5 } } });
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({ entityName: "ORDER", entityId: "order-1", changes: { event: "STOCK_REDUCED", stockId: "stock-1", quantity: 5 } }), expect.anything());
  });

  it("refuses when the recorded row no longer covers the quantity", async () => {
    const d = db();
    d.supplierStock.updateMany.mockResolvedValue({ count: 0 });
    await expect(reduceStockForOrder(d, { ...order, supplierId: "sup-1", productId: "prod-1", quantity: 50 })).resolves.toBe("short");
    expect(m.audit).not.toHaveBeenCalled();
  });
});

describe("restoring stock when an order is rejected", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does nothing when the order never took stock", async () => {
    const d = db();
    await expect(restoreStockForOrder(d, order)).resolves.toBe("none");
    expect(d.supplierStock.updateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });

  it("gives back exactly what was taken and audits the restore", async () => {
    const d = db();
    d.auditLog.findMany.mockResolvedValue([{ changes: { event: "STOCK_REDUCED", stockId: "stock-1", quantity: 5 } }]);
    await expect(restoreStockForOrder(d, order)).resolves.toBe("restored");
    expect(d.supplierStock.updateMany).toHaveBeenCalledWith({ where: { id: "stock-1" }, data: { quantity: { increment: 5 } } });
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({ changes: { event: "STOCK_RESTORED", stockId: "stock-1", quantity: 5 } }), expect.anything());
  });

  it("restores only once when the rejection runs again", async () => {
    const d = db();
    d.auditLog.findMany.mockResolvedValue([
      { changes: { event: "STOCK_REDUCED", stockId: "stock-1", quantity: 5 } },
      { changes: { event: "STOCK_RESTORED", stockId: "stock-1", quantity: 5 } },
    ]);
    await expect(restoreStockForOrder(d, order)).resolves.toBe("already");
    expect(d.supplierStock.updateMany).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });
});
