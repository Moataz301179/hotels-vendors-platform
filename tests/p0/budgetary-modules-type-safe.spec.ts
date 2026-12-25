import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  waitFindFirst: vi.fn(),
  waitFindFirstOrThrow: vi.fn(),
  waitCreate: vi.fn(),
  waitUpdate: vi.fn(),
  storeCreate: vi.fn(),
  configFindFirst: vi.fn(),
  configCreate: vi.fn(),
  configUpdate: vi.fn(),
  topicUpsert: vi.fn(),
  recordFindFirst: vi.fn(),
  heatFindFirst: vi.fn(),
  lineFindMany: vi.fn(),
  spendFindFirst: vi.fn(),
  spendCreate: vi.fn(),
  spendUpdate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => {
  const tx = { spendRecord: { findFirst: m.spendFindFirst, create: m.spendCreate, update: m.spendUpdate } };
  return {
    prisma: {
      solverApprovalWaitPeriod: { findFirst: m.waitFindFirst, findFirstOrThrow: m.waitFindFirstOrThrow, create: m.waitCreate, update: m.waitUpdate },
      dimensionStore: { create: m.storeCreate },
      dimensionStoreConfig: { findFirst: m.configFindFirst, create: m.configCreate, update: m.configUpdate },
      dimensionStoreTopicConfig: { upsert: m.topicUpsert },
      dimensionRecord: { findFirst: m.recordFindFirst },
      latestPriceWinnerHeat: { findFirst: m.heatFindFirst },
      purchaseOrderLineItem: { findMany: m.lineFindMany },
      $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(tx),
    },
  };
});

import { Prisma } from "@prisma/client";
import {
  canSolverApprove,
  expireWaitPeriod,
  recordSolverApproval,
} from "@/lib/procurement-budgetary/options/solver-wait-period";
import {
  addTopicConfig,
  computePriceWinnerHeat,
  updateConfig,
} from "@/lib/procurement-budgetary/dimension/dimension-store";
import { writeSpendRecords } from "@/lib/procurement-budgetary/budget/budget-helper";

beforeEach(() => vi.resetAllMocks());

describe("solver wait period (tenant-scoped, typed)", () => {
  const input = { tenantId: "tenant-a", supplierId: "sup-1", hotelId: "hotel-1", poId: "po-1" };

  it("blocks a second approval inside the 10-day window with the exact message", async () => {
    const end = new Date(Date.now() + 5 * 86400000);
    m.waitFindFirst.mockResolvedValue({ id: "w1", periodEnd: end, status: "ACTIVE" });
    const result = await recordSolverApproval(input);
    expect(result.allowed).toBe(false);
    expect(result.nextAllowedAt).toBe(end);
    expect(result.reason).toBe(`APPROVAL_BLOCKED_SOLVER_WAIT — next approval allowed after ${end.toISOString()}`);
    expect(m.waitFindFirst.mock.calls[0][0].where).toMatchObject({ tenantId: "tenant-a", supplierId: "sup-1", hotelId: "hotel-1", status: "ACTIVE", deletedAt: null });
    expect(m.waitCreate).not.toHaveBeenCalled();
  });

  it("creates a tenant-scoped ACTIVE row with waitDays=10 when none is active", async () => {
    m.waitFindFirst.mockResolvedValue(null);
    m.waitCreate.mockResolvedValue({ id: "w2", periodEnd: new Date(Date.now() + 10 * 86400000) });
    const result = await recordSolverApproval(input);
    expect(result.allowed).toBe(true);
    expect(m.waitCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-a", purchaseOrderId: "po-1", supplierId: "sup-1", hotelId: "hotel-1", waitDays: 10, status: "ACTIVE" });
  });

  it("requires a tenantId (never writes the old placeholder tenant)", async () => {
    await expect(recordSolverApproval({ ...input, tenantId: "" })).rejects.toThrow("TENANT_ID_REQUIRED");
    expect(m.waitCreate).not.toHaveBeenCalled();
  });

  it("canSolverApprove reflects the active row and blocks without tenantId", async () => {
    m.waitFindFirst.mockResolvedValue({ periodEnd: new Date(Date.now() - 1000) });
    expect(await canSolverApprove({ tenantId: "tenant-a", supplierId: "sup-1", hotelId: "hotel-1" })).toBe(true);
    m.waitFindFirst.mockResolvedValue({ periodEnd: new Date(Date.now() + 86400000) });
    expect(await canSolverApprove({ tenantId: "tenant-a", supplierId: "sup-1", hotelId: "hotel-1" })).toBe(false);
    await expect(canSolverApprove({ tenantId: "", supplierId: "sup-1", hotelId: "hotel-1" })).rejects.toThrow("TENANT_ID_REQUIRED");
  });

  it("expireWaitPeriod is tenant-scoped, throws when missing, and is idempotent when already expired", async () => {
    m.waitFindFirst.mockResolvedValue({ id: "w1", status: "EXPIRED" });
    m.waitFindFirstOrThrow.mockResolvedValue({ id: "w1", status: "EXPIRED" });
    await expect(expireWaitPeriod({ tenantId: "tenant-a", id: "w1" })).resolves.toMatchObject({ id: "w1", status: "EXPIRED" });
    expect(m.waitUpdate).not.toHaveBeenCalled();

    m.waitFindFirst.mockResolvedValue({ id: "w1", status: "ACTIVE" });
    m.waitUpdate.mockResolvedValue({ id: "w1", status: "EXPIRED" });
    await expect(expireWaitPeriod({ tenantId: "tenant-a", id: "w1" })).resolves.toMatchObject({ status: "EXPIRED" });
    expect(m.waitUpdate.mock.calls[0][0]).toMatchObject({ where: { id: "w1" }, data: { status: "EXPIRED" } });

    m.waitFindFirst.mockResolvedValue(null);
    await expect(expireWaitPeriod({ tenantId: "tenant-a", id: "missing" })).rejects.toThrow("SOLVER_WAIT_PERIOD_NOT_FOUND");
  });
});

describe("dimension store (typed Prisma, no composite-key casts)", () => {
  it("creates a config when none exists and updates the existing tenant config otherwise", async () => {
    m.configFindFirst.mockResolvedValue(null);
    m.configCreate.mockResolvedValue({ id: "cfg-1", topics: ["price"] });
    let result = await updateConfig("tenant-a", "store-1", { topics: ["price"], heatWindowDays: 7 });
    expect(result).toEqual({ id: "cfg-1", topics: ["price"] });
    expect(m.configCreate.mock.calls[0][0].data).toMatchObject({ storeId: "store-1", tenantId: "tenant-a", heatWindowDays: 7 });

    m.configFindFirst.mockResolvedValue({ id: "cfg-1" });
    m.configUpdate.mockResolvedValue({ id: "cfg-1", topics: ["price", "stock"] });
    result = await updateConfig("tenant-a", "store-1", { topics: ["price", "stock"] });
    expect(result.topics).toEqual(["price", "stock"]);
    expect(m.configUpdate.mock.calls[0][0].where).toEqual({ id: "cfg-1" });
  });

  it("addTopicConfig resolves the parent config and uses the valid compound unique key", async () => {
    m.configFindFirst.mockResolvedValue({ id: "cfg-1" });
    m.topicUpsert.mockResolvedValue({ id: "topic-1", topic: "price", categories: ["F_AND_B"] });
    const result = await addTopicConfig("store-1", "tenant-a", "price", ["F_AND_B"]);
    expect(result).toEqual({ id: "topic-1", topic: "price", categories: ["F_AND_B"] });
    expect(m.topicUpsert.mock.calls[0][0]).toMatchObject({
      where: { storeId_topic: { storeId: "store-1", topic: "price" } },
      create: { storeId: "store-1", tenantId: "tenant-a", topic: "price", configId: "cfg-1" },
    });
  });

  it("addTopicConfig refuses to create an orphan topic without a parent config", async () => {
    m.configFindFirst.mockResolvedValue(null);
    await expect(addTopicConfig("store-1", "tenant-a", "price", [])).rejects.toThrow("DIMENSION_STORE_CONFIG_REQUIRED");
    expect(m.topicUpsert).not.toHaveBeenCalled();
  });

  it("computePriceWinnerHeat returns a null score safely when config or heat is missing", async () => {
    m.configFindFirst.mockResolvedValue(null);
    expect(await computePriceWinnerHeat("store-1", "price", "F_AND_B", "SKU-1")).toEqual({ heatScore: null, status: "STALE" });

    m.configFindFirst.mockResolvedValue({ heatWindowDays: 7, primaryLookbackHours: 24, primaryLookbackDays: 1 });
    m.recordFindFirst.mockResolvedValue(null);
    m.heatFindFirst.mockResolvedValue({ heatScore: 72, status: "ACTIVE" });
    expect(await computePriceWinnerHeat("store-1", "price", "F_AND_B", "SKU-1", "tenant-a")).toEqual({ heatScore: 72, status: "ACTIVE" });
    expect(m.heatFindFirst.mock.calls[0][0].where).toMatchObject({ storeId: "store-1", tenantId: "tenant-a" });
  });
});

describe("budget helper writeSpendRecords (idempotent recompute, typed Decimal)", () => {
  const po = {
    id: "po-1", tenantId: "tenant-a", hotelId: "hotel-1", totalAmount: new Prisma.Decimal("500.00"),
    createdAt: new Date("2026-12-10T00:00:00.000Z"),
  } as unknown as Parameters<typeof writeSpendRecords>[0];

  it("recomputes absolute monthly category spend and creates/updates SpendRecord rows", async () => {
    m.lineFindMany.mockResolvedValue([
      { category: "F_AND_B", total: new Prisma.Decimal("300.00") },
      { category: "F_AND_B", total: new Prisma.Decimal("200.00") },
      { category: null, total: new Prisma.Decimal("99.00") },
    ]);
    m.spendFindFirst.mockResolvedValue(null);
    m.spendCreate.mockResolvedValue({ id: "sr-1" });
    const result = await writeSpendRecords(po);
    expect(result.changed).toBe(1);
    expect(m.lineFindMany.mock.calls[0][0].where).toMatchObject({ deletedAt: null, purchaseOrder: { tenantId: "tenant-a", hotelId: "hotel-1", deletedAt: null } });
    expect(m.spendCreate.mock.calls[0][0].data).toMatchObject({ tenantId: "tenant-a", hotelId: "hotel-1", year: 2026, month: 12, category: "F_AND_B", orderCount: 2 });
    expect(String(m.spendCreate.mock.calls[0][0].data.amount)).toBe("500");
  });

  it("re-running is idempotent: identical absolute values produce no update/create", async () => {
    m.lineFindMany.mockResolvedValue([{ category: "F_AND_B", total: new Prisma.Decimal("500.00") }]);
    m.spendFindFirst.mockResolvedValue({ id: "sr-1", orderCount: 1, amount: new Prisma.Decimal("500.00") });
    const result = await writeSpendRecords(po);
    expect(result.changed).toBe(0);
    expect(m.spendUpdate).not.toHaveBeenCalled();
    expect(m.spendCreate).not.toHaveBeenCalled();
  });

  it("updates when the recomputed amount differs and skips rows without a hotelId", async () => {
    m.lineFindMany.mockResolvedValue([{ category: "F_AND_B", total: new Prisma.Decimal("600.00") }]);
    m.spendFindFirst.mockResolvedValue({ id: "sr-1", orderCount: 1, amount: new Prisma.Decimal("500.00") });
    m.spendUpdate.mockResolvedValue({ id: "sr-1" });
    const result = await writeSpendRecords(po);
    expect(result.changed).toBe(1);
    expect(m.spendUpdate.mock.calls[0][0].data.orderCount).toBe(1);

    const noHotel = { ...po, hotelId: null } as unknown as Parameters<typeof writeSpendRecords>[0];
    m.lineFindMany.mockClear();
    expect(await writeSpendRecords(noHotel)).toMatchObject({ changed: 0 });
    expect(m.lineFindMany).not.toHaveBeenCalled();
  });
});
