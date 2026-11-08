import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Contract for the workspace "Today" operational-records surface.
 *
 * Source-contract evidence: these assertions read the actual route module and
 * mock only the boundary (auth + Prisma). They prove tenant scope is applied
 * and that every platform role receives at least one record section — the
 * property the zero-permission roles previously violated.
 */

const m = vi.hoisted(() => ({
  actor: vi.fn(),
  orderFindMany: vi.fn(),
  rfqFindMany: vi.fn(),
  quoteFindMany: vi.fn(),
  productFindMany: vi.fn(),
  shipmentFindMany: vi.fn(),
  fundingFindMany: vi.fn(),
  invoiceFindMany: vi.fn(),
  tenantFindMany: vi.fn(),
  supplierFindMany: vi.fn(),
  auditFindMany: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findMany: m.orderFindMany },
    rfqRequest: { findMany: m.rfqFindMany },
    procurementQuote: { findMany: m.quoteFindMany },
    product: { findMany: m.productFindMany },
    shipment: { findMany: m.shipmentFindMany },
    factoringRequest: { findMany: m.fundingFindMany },
    invoice: { findMany: m.invoiceFindMany },
    tenant: { findMany: m.tenantFindMany },
    supplier: { findMany: m.supplierFindMany },
    auditLog: { findMany: m.auditFindMany },
  },
}));

import { GET } from "@/app/api/v2/dashboard/records/route";

const empty = () => Promise.resolve([]);

describe("dashboard operational records", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    [
      m.orderFindMany, m.rfqFindMany, m.quoteFindMany, m.productFindMany, m.shipmentFindMany,
      m.fundingFindMany, m.invoiceFindMany, m.tenantFindMany, m.supplierFindMany, m.auditFindMany,
    ].forEach((fn) => fn.mockImplementation(empty));
  });

  it("rejects an unauthenticated caller", async () => {
    m.actor.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({ error: "UNAUTHENTICATED" });
  });

  it.each([
    ["HOTEL", ["orders", "rfqs", "quotes"]],
    ["SUPPLIER", ["orders", "products", "rfqs"]],
    ["SHIPPING", ["shipments"]],
    ["FACTORING", ["requests", "invoices"]],
    ["ADMIN", ["tenants", "orders", "suppliers", "audit"]],
  ] as const)("returns the %s record sections", async (role, expectedKeys) => {
    m.actor.mockResolvedValue({ id: "u1", tenantId: "tenant-1", platformRole: role, supplierId: "sup-1" });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.role).toBe(role);
    expect(body.sections.map((s: { key: string }) => s.key)).toEqual(expectedKeys);
  });

  it("scopes every hotel query to the caller's tenant", async () => {
    m.actor.mockResolvedValue({ id: "u1", tenantId: "tenant-1", platformRole: "HOTEL" });
    await GET();
    for (const fn of [m.orderFindMany, m.rfqFindMany, m.quoteFindMany]) {
      const arg = fn.mock.calls[0][0] as { where: Record<string, unknown> };
      expect(arg.where.tenantId).toBe("tenant-1");
      expect(arg.where.deletedAt).toBeNull();
    }
  });

  it("never substitutes a supplier identity for tenant scope", async () => {
    m.actor.mockResolvedValue({ id: "u1", tenantId: "tenant-1", platformRole: "SUPPLIER", supplierId: "sup-1" });
    await GET();
    for (const fn of [m.orderFindMany, m.productFindMany, m.rfqFindMany]) {
      const arg = fn.mock.calls[0][0] as { where: Record<string, unknown> };
      expect(arg.where.tenantId).toBe("tenant-1");
      expect(arg.where.supplierId).toBe("sup-1");
    }
  });

  it("keeps the admin audit read inside the caller's own tenant", async () => {
    m.actor.mockResolvedValue({ id: "u1", tenantId: "tenant-1", platformRole: "ADMIN" });
    await GET();
    const arg = m.auditFindMany.mock.calls[0][0] as { where: Record<string, unknown> };
    expect(arg.where.tenantId).toBe("tenant-1");
  });

  it("renders an explicit empty state rather than fabricating rows", async () => {
    m.actor.mockResolvedValue({ id: "u1", tenantId: "tenant-1", platformRole: "SHIPPING" });
    const body = await (await GET()).json();
    expect(body.sections[0].rows).toEqual([]);
    expect(body.sections[0].empty).toBeTruthy();
  });
});
