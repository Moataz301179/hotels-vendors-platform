import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ actor: vi.fn(), supplierFind: vi.fn(), create: vi.fn(), findMany: vi.fn(), audit: vi.fn(), tx: vi.fn() }));
vi.mock("@/lib/v2-auth", () => ({ getSupplierStockActor: m.actor }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.audit }));
vi.mock("@/lib/prisma", () => ({ prisma: { supplier: { findUnique: m.supplierFind }, supplierStock: { findMany: m.findMany }, $transaction: m.tx } }));

import { GET, POST } from "@/app/api/v2/supplier/stock/route";

const item = (n: number) => ({ sku: `S${n}`, supplierSku: `SS${n}`, quantity: n, unitOfMeasure: "box", location: "Cairo" });
const post = (items: unknown[]) => POST(new Request("https://x.test/api/v2/supplier/stock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items, source: "EXCEL" }) }));
const actor = { id: "user-1", supplierId: "sup-1", tenantId: "t1", platformRole: "SUPPLIER" };

describe("supplier stock route", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue(actor);
    m.supplierFind.mockImplementation(({ where }: { where: { id: string } }) => Promise.resolve(where.id === "sup-1" ? { id: "sup-1", tenantId: "t1", name: "S" } : null));
    m.create.mockImplementation(({ data }: { data: { sku: string } }) => Promise.resolve({ id: `stock-${data.sku}` }));
    m.audit.mockResolvedValue("a");
    m.tx.mockImplementation((fn: (tx: unknown) => unknown) => fn({ supplierStock: { create: m.create } }));
    m.findMany.mockResolvedValue([]);
  });

  it("maps the user to the supplier profile, not the user id", async () => {
    const res = await post([item(1)]);
    expect(res.status).toBe(200);
    expect(m.supplierFind).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "sup-1" } }));
    expect(m.create).toHaveBeenCalledWith({ data: expect.objectContaining({ supplierId: "sup-1", tenantId: "t1", status: "SUBMITTED" }) });
    const body = await res.json();
    expect(body.created).toBe(1);
    expect(body.errors).toEqual([]);
  });

  it("rejects a user without a supplier profile on POST and GET", async () => {
    m.actor.mockResolvedValue({ ...actor, supplierId: null });
    expect((await post([item(1)])).status).toBe(403);
    expect((await GET(new Request("https://x.test/api/v2/supplier/stock"))).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.findMany).not.toHaveBeenCalled();
  });

  it("rejects a supplier from another tenant and non-supplier roles", async () => {
    m.supplierFind.mockResolvedValue({ id: "sup-1", tenantId: "other", name: "S" });
    expect((await post([item(1)])).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();
    m.actor.mockResolvedValue({ ...actor, platformRole: "ADMIN" });
    expect((await post([item(1)])).status).toBe(403);
    m.actor.mockResolvedValue(null);
    expect((await post([item(1)])).status).toBe(401);
  });

  it("POST and GET use the same supplier and tenant", async () => {
    await post([item(1)]);
    await GET(new Request("https://x.test/api/v2/supplier/stock"));
    expect(m.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: "t1", supplierId: "sup-1", deletedAt: null } }));
    expect(m.create.mock.calls[0][0].data.supplierId).toBe("sup-1");
  });

  it("reports a partial failure per row without raw error text and counts only saved rows", async () => {
    m.create.mockImplementation(({ data }: { data: { sku: string } }) => data.sku === "S2" ? Promise.reject(Object.assign(new Error("Unique constraint failed on secret_index"), { code: "P2002" })) : Promise.resolve({ id: `stock-${data.sku}` }));
    const body = await (await post([item(1), item(2), item(3)])).json();
    expect(body.created).toBe(2);
    expect(body.errors).toEqual([{ sku: "S2", supplierSku: "SS2", error: "DUPLICATE_SUPPLIER_SKU" }]);
    expect(JSON.stringify(body)).not.toContain("secret_index");
    expect(body.message).toBe("2 saved, 1 rejected.");
  });

  it("writes the audit entry inside the same transaction and rolls the row back if the audit fails", async () => {
    await post([item(1)]);
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({ entityName: "SUPPLIER_STOCK", tenantId: "t1" }), expect.anything());
    m.audit.mockRejectedValue(new Error("audit down"));
    m.tx.mockImplementation(async (fn: (tx: unknown) => unknown) => { try { return await fn({ supplierStock: { create: m.create } }); } catch (e) { throw e; } });
    const body = await (await post([item(5)])).json();
    expect(body.created).toBe(0);
    expect(body.errors).toEqual([{ sku: "S5", supplierSku: "SS5", error: "ROW_REJECTED" }]);
  });

  it("GET returns an inventory array with the exact fields the saved-stock list reads", async () => {
    m.findMany.mockResolvedValue([{ id: "st1", sku: "S1", barcode: null, gtin: null, supplierSku: "SS1", unspsc: null, quantity: 4, unitOfMeasure: "box", location: "Cairo", remarks: null, source: "EXCEL", status: "VERIFIED", capturedAt: new Date("2026-11-25T08:00:00Z") }]);
    const res = await GET(new Request("https://x.test/api/v2/supplier/stock"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(body.inventory)).toBe(true);
    expect(body.inventory[0]).toEqual(expect.objectContaining({ stockId: "st1", sku: "S1", supplierSku: "SS1", quantity: 4, unitOfMeasure: "box", location: "Cairo", status: "VERIFIED", capturedAt: "2026-11-25T08:00:00.000Z" }));
    expect(body.supplierId).toBe("sup-1");
  });

  it("unverified registered supplier can upload and sees its stock as PRIVATE", async () => {
    m.actor.mockResolvedValue({ ...actor, status: "PENDING_VERIFICATION" });
    m.supplierFind.mockResolvedValue({ id: "sup-1", tenantId: "t1", status: "ACTIVE", isVerified: false, taxId: "1", deletedAt: null });
    expect((await post([item(1)])).status).toBe(200);
    const body = await (await GET(new Request("https://x.test/api/v2/supplier/stock"))).json();
    expect(body.visibility).toBe("PRIVATE");
  });
});
