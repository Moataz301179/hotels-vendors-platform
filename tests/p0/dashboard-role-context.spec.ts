import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  actor: vi.fn(), orderCount: vi.fn(), orderFindMany: vi.fn(), rfqCount: vi.fn(), opportunityCount: vi.fn(), savingsAggregate: vi.fn(),
  productCount: vi.fn(), supplierCount: vi.fn(), shipmentCount: vi.fn(), fundingCount: vi.fn(), potentialAggregate: vi.fn(),
  invoiceCount: vi.fn(), invoiceFindMany: vi.fn(), spendAggregate: vi.fn(), spendGroupBy: vi.fn(), hotelFindUnique: vi.fn(),
}));

vi.mock("@/lib/v2-auth", () => ({ getActor: m.actor }));
vi.mock("@/lib/prisma", () => ({ prisma: {
  order: { count: m.orderCount, findMany: m.orderFindMany }, rfqRequest: { count: m.rfqCount }, opportunity: { count: m.opportunityCount, aggregate: m.potentialAggregate },
  savingsLedger: { aggregate: m.savingsAggregate }, product: { count: m.productCount }, supplier: { count: m.supplierCount },
  shipment: { count: m.shipmentCount }, factoringRequest: { count: m.fundingCount },
  invoice: { count: m.invoiceCount, findMany: m.invoiceFindMany },
  spendRecord: { aggregate: m.spendAggregate, groupBy: m.spendGroupBy },
  hotel: { findUnique: m.hotelFindUnique },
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
    m.hotelFindUnique.mockResolvedValue(null);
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
    m.spendGroupBy.mockResolvedValue([{ year: 2026, month: 10, category: 'GUEST_SUPPLIES', _sum: { amount: 125000 } }, { year: 2026, month: 11, category: 'GUEST_SUPPLIES', _sum: { amount: 48000 } }]);
    m.hotelFindUnique.mockResolvedValue({ creditLimit: "500000", creditUsed: "120000" });

    const payload = await (await GET()).json();
    expect(payload.hotel).toMatchObject({
      stages: { awaitingApproval: 3, exceptions: 1 },
      spend: { current: 0 },
      credit: { limit: 500000, used: 120000 },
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

  it("never attaches hotel operations for ADMIN", async () => {
    m.actor.mockResolvedValue({ id: "user-3", tenantId: "adm-1", platformRole: "ADMIN", role: "ADMIN_USER" });
    const payload = await (await GET()).json();
    expect(payload.hotel).toBeUndefined();
  });
});
