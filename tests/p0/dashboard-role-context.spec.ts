import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(), orderCount: vi.fn(), orderFindMany: vi.fn(), rfqCount: vi.fn(), opportunityCount: vi.fn(), savingsAggregate: vi.fn(),
  productCount: vi.fn(), supplierCount: vi.fn(), shipmentCount: vi.fn(), fundingCount: vi.fn(), potentialAggregate: vi.fn(),
  grantFindMany: vi.fn(), invoiceCount: vi.fn(), invoiceFindMany: vi.fn(), spendAggregate: vi.fn(), spendGroupBy: vi.fn(), creditLineFindMany: vi.fn(), creditReservationAggregate: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  order: { count: m.orderCount, findMany: m.orderFindMany }, rfqRequest: { count: m.rfqCount }, opportunity: { count: m.opportunityCount, aggregate: m.potentialAggregate },
  savingsLedger: { aggregate: m.savingsAggregate }, product: { count: m.productCount }, supplier: { count: m.supplierCount },
  shipment: { count: m.shipmentCount }, factoringRequest: { count: m.fundingCount },
  invoice: { count: m.invoiceCount, findMany: m.invoiceFindMany },
  spendRecord: { aggregate: m.spendAggregate, groupBy: m.spendGroupBy },
  creditLine: { findMany: m.creditLineFindMany },
  creditReservation: { aggregate: m.creditReservationAggregate },
  rfqSupplierAccess: { findMany: m.grantFindMany },
} }));

import { GET } from "@/app/api/v2/dashboard/route";

describe("dashboard role context", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.actor.mockResolvedValue({ id: "user-1", tenantId: "hotel-1", hotelId: "hv-hotel-1", platformRole: "HOTEL", role: "RECEIVING_CLERK" });
    [m.orderCount, m.rfqCount, m.opportunityCount, m.productCount, m.supplierCount, m.shipmentCount, m.fundingCount, m.invoiceCount].forEach((fn) => fn.mockResolvedValue(0));
    [m.orderFindMany, m.invoiceFindMany, m.spendGroupBy].forEach((fn) => fn.mockResolvedValue([]));
    m.savingsAggregate.mockResolvedValue({ _sum: { realizedAmount: 0, verifiedAmount: 0, potentialSaving: 0 } });
    m.spendAggregate.mockResolvedValue({ _sum: { amount: 0 } });
    m.creditLineFindMany.mockResolvedValue([]);
    m.creditReservationAggregate.mockResolvedValue({ _sum: { amount: 0, releasedAmount: 0 } });
    m.grantFindMany.mockResolvedValue([]);
    m.potentialAggregate.mockResolvedValue({ _sum: { potentialImpact: 0 } });
  });

  it("returns organization role for a scoped workspace", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ role: "HOTEL", organizationRole: "RECEIVING_CLERK" });
  });

  it("returns the hotel operational picture for the HOTEL role", async () => {
    m.orderCount.mockImplementation((args: { where: { status?: string } }) => {
      if (args.where?.status === "PENDING_APPROVAL") return Promise.resolve(3);
      if (args.where?.status === "DISPUTED") return Promise.resolve(1);
      return Promise.resolve(0);
    });
    m.orderFindMany.mockImplementation((args: { where: { status?: string } }) => {
      if (args.where?.status === "PENDING_APPROVAL") return Promise.resolve([{ orderNumber: "HV-1001", createdAt: new Date() }]);
      return Promise.resolve([]);
    });
    m.spendGroupBy.mockResolvedValue([{ category: "FOOD_BEVERAGE", year: 2026, month: 10, _sum: { amount: 125000 } }, { category: "FOOD_BEVERAGE", year: 2026, month: 11, _sum: { amount: 48000 } }]);
    m.creditLineFindMany.mockResolvedValue([{ limit: "500000", used: "0" }]);
    m.creditReservationAggregate.mockResolvedValue({ _sum: { amount: "120000", releasedAmount: "0" } });

    // Freeze the clock mid-month: the reorder-window signal depends on how far into the month "now" is.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-15T12:00:00Z"));
    const payload = await (await GET()).json();
    vi.useRealTimers();
    expect(payload.hotel).toMatchObject({
      stages: { awaitingApproval: 3, exceptions: 1 },
      spend: { current: 0 },
      credit: { limit: 500000, used: 120000, available: 380000, source: "RESERVATION_LEDGER" },
    });
    // series keeps the trailing window, newest month last
    expect(payload.hotel.spend.series).toHaveLength(2);
    expect(payload.hotel.spend.series[1]).toMatchObject({ label: "Nov 2026", amount: 48000 });
    expect(payload.hotel.urgent[0]).toMatchObject({ title: "Approval waiting — HV-1001", href: "/orders?view=approval" });
  });

  it("keeps supplier scope isolated from the hotel operational picture", async () => {
    m.actor.mockResolvedValue({ id: "user-2", tenantId: "sup-1", platformRole: "SUPPLIER", role: "SUPPLIER_USER", supplierId: "supplier-1" });
    const payload = await (await GET()).json();
    expect(payload.hotel).toBeUndefined();
    // all order counts must be supplier-scoped, never tenant-scoped
    m.orderCount.mock.calls.forEach(([args]) => {
      expect(args.where.supplierId).toBe("supplier-1");
      expect(args.where.tenantId).toBeUndefined();
    });
  });

  it("counts a supplier's RFQs through its grants, not RfqRequest.supplierId (which is null for sealed RFQs)", async () => {
    m.actor.mockResolvedValue({ id: "user-2", tenantId: "sup-1", platformRole: "SUPPLIER", role: "SUPPLIER_USER", supplierId: "supplier-1" });
    m.grantFindMany.mockResolvedValue([{ rfqId: "r1" }, { rfqId: "r2" }]);
    m.rfqCount.mockResolvedValue(2);
    const payload = await (await GET()).json();
    expect(m.grantFindMany).toHaveBeenCalledWith({ where: { supplierId: "supplier-1", supplierTenantId: "sup-1", revokedAt: null }, select: { rfqId: true } });
    expect(m.rfqCount).toHaveBeenCalledWith({ where: { id: { in: ["r1", "r2"] }, deletedAt: null, status: { in: ["PENDING", "QUOTED"] } } });
    expect(payload.metrics.rfqs).toBe(2);
  });

  it("a supplier with no grants sees zero assigned RFQs without a count query", async () => {
    m.actor.mockResolvedValue({ id: "user-2", tenantId: "sup-1", platformRole: "SUPPLIER", role: "SUPPLIER_USER", supplierId: "supplier-1" });
    const payload = await (await GET()).json();
    expect(payload.metrics.rfqs).toBe(0);
    expect(m.rfqCount).not.toHaveBeenCalled();
  });

  it("never attaches hotel operations for ADMIN", async () => {
    m.actor.mockResolvedValue({ id: "user-3", tenantId: "adm-1", platformRole: "ADMIN", role: "ADMIN_USER" });
    const payload = await (await GET()).json();
    expect(payload.hotel).toBeUndefined();
  });

  it("rejects legacy roles that are not part of the HOTELSVENDORS access matrix", async () => {
    m.actor.mockResolvedValue({ id: "user-legacy", tenantId: "legacy-1", platformRole: "MARKETING", role: "DEPARTMENT_HEAD" });
    const response = await GET();
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "WEB_ROLE_NOT_ALLOWED" });
  });
});
