import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  productFindFirst: vi.fn(),
  journalEntryFindFirst: vi.fn(),
  journalEntryCreate: vi.fn(),
  journalLineCreate: vi.fn(),
  notification: vi.fn(),
  coaFindFirst: vi.fn(),
  coaCreate: vi.fn(),
  coaUpdate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findFirst: m.productFindFirst },
    journalEntry: { findFirst: m.journalEntryFindFirst, create: m.journalEntryCreate },
    journalLine: { create: m.journalLineCreate },
    chartOfAccount: { findFirst: m.coaFindFirst, update: m.coaUpdate, create: m.coaCreate },
    $transaction: m.transaction,
  },
}));
vi.mock("@/lib/notifications/service", () => ({ notify: m.notification }));

import { recordWastage, WASTAGE_REASONS, UNIT_COST_CATEGORIES, isWastageRole } from "@/lib/wastage/service";

const reporter = { id: "user-1", platformRole: "HOTEL", role: "RECEIVING_CLERK" };
const baseInput = {
  tenantId: "tenant-a",
  hotelId: "hotel-a",
  reporter,
  productId: "product-a",
  quantity: 5,
  reason: "SPOILED" as const,
  category: "FOOD" as const,
  notes: null,
  clientSubmissionId: "11111111-1111-4111-8111-111111111111",
  capturedAt: new Date("2026-12-19T12:00:00Z"),
};
const inventoryAcct = { id: "acct-inventory", code: "1100", name: "Inventory — Food" };
const grIrAcct = { id: "acct-grir", code: "2000", name: "GR/IR Clearing" };

describe("wastage service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.productFindFirst.mockResolvedValue({ id: "product-a", unitPrice: "12.50", sku: "SKU-1", name: "Produce" });
    m.journalEntryFindFirst.mockResolvedValue(null);
    m.journalEntryCreate.mockImplementation((args: { data: unknown }) => Promise.resolve({ id: "je-1", entryNumber: "JE-1", ...args }));
    m.journalLineCreate.mockImplementation(() => Promise.resolve({ id: "jl-1" }));
    // postJournal uses prisma.$transaction (NOT the mocked prisma.$transaction
    // on the service's own module) directly through chart-of-accounts. Set it up.
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({
      journalEntry: { create: m.journalEntryCreate },
      journalLine: { create: m.journalLineCreate },
      chartOfAccount: { findFirst: m.coaFindFirst, update: m.coaUpdate, create: m.coaCreate },
    }));
    m.notification.mockResolvedValue({ notificationId: "n1", delivered: false, channel: "IN_APP" });
    m.coaFindFirst.mockImplementation((args: { where: { code?: string } }) => {
      const code = args.where.code;
      return Promise.resolve(code === "2000" ? grIrAcct : code === "1100" ? inventoryAcct : null);
    });
    m.coaCreate.mockResolvedValue({});
    m.coaUpdate.mockResolvedValue({});
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({}));
  });

  it("rejects a quantity that is not a positive integer", async () => {
    const result = await recordWastage({ ...baseInput, quantity: 0 });
    if ("error" in result && "status" in result) {
      expect(result.status).toBe(400);
      expect(result.error).toBe("WASTAGE_QUANTITY_REQUIRED");
    } else {
      throw new Error("expected an error");
    }
  });

  it("rejects a wastage reason outside the closed taxonomy", async () => {
    const result = await recordWastage({ ...baseInput, reason: "DAMAGED" as never });
    if ("error" in result && "status" in result) {
      expect(result.status).toBe(400);
      expect(result.error).toBe("WASTAGE_REASON_INVALID");
    } else {
      throw new Error("expected an error");
    }
  });

  it("rejects a product whose unit price is not recorded rather than guessing a cost", async () => {
    m.productFindFirst.mockResolvedValue({ id: "product-a", unitPrice: null, sku: "SKU-1", name: "Produce" });
    const result = await recordWastage(baseInput);
    if ("error" in result && "status" in result) {
      expect(result.status).toBe(400);
      expect(result.error).toBe("WASTAGE_PRODUCT_UNPRICED");
    } else {
      throw new Error("expected an error");
    }
  });

  it("rejects a role outside the receiving-roles taxonomy before any database read", async () => {
    const result = await recordWastage({ ...baseInput, reporter: { ...reporter, role: "DEPARTMENT_HEAD" } });
    if ("error" in result && "status" in result) {
      expect(result.status).toBe(403);
      expect(result.error).toBe("WASTAGE_ROLE_REQUIRED");
    } else {
      throw new Error("expected an error");
    }
    expect(m.productFindFirst).not.toHaveBeenCalled();
  });

  it("records wastage against the inventory account and writes one audit-chained in-app notification", async () => {
    m.coaFindFirst.mockImplementation((args: { where: { code?: string } }) => {
      const code = args.where.code;
      return Promise.resolve(code === "2000" ? grIrAcct : code === "1100" ? inventoryAcct : null);
    });
    // postJournal uses prisma.$transaction directly (NOT via the mocked $transaction
    // in this spec's top-level `m.transaction`), so we wire the mocked prisma to
    // resolve the transaction callback with the tx shape postJournal expects.
    m.transaction.mockImplementation((fn: (tx: unknown) => unknown) => fn({
      journalEntry: { create: m.journalEntryCreate },
      journalLine: { create: m.journalLineCreate },
      chartOfAccount: { findFirst: m.coaFindFirst, update: m.coaUpdate, create: m.coaCreate },
    }));
    m.journalEntryCreate.mockImplementation((args: { data: unknown }) => Promise.resolve({ id: "je-1", entryNumber: "JE-1", ...args }));
    m.journalEntryFindFirst.mockResolvedValue(null);
    const result = await recordWastage(baseInput);
    if (!("id" in result)) throw new Error("expected success");
    expect(result.journalEntryNumber).toBe("JE-1");
    expect(result.estimatedCost).toBeCloseTo(62.50, 2);
    expect(result.replayed).toBe(false);
    // Notification is always in-app, never an external channel.
    expect(m.notification).toHaveBeenCalledTimes(1);
    expect(m.notification.mock.calls[0][0]).toMatchObject({ channel: "IN_APP", type: "SYSTEM", entityType: "JOURNAL_ENTRY" });
  });

  it("is idempotent: a replayed clientSubmissionId returns the existing journal, writes nothing", async () => {
    m.journalEntryFindFirst.mockResolvedValue({ id: "je-existing", entryNumber: "JE-EXISTING" });
    const result = await recordWastage(baseInput);
    if (!("id" in result)) throw new Error("expected success");
    expect(result.journalEntryNumber).toBe("JE-EXISTING");
    expect(result.replayed).toBe(true);
    expect(m.journalEntryCreate).not.toHaveBeenCalled();
    expect(m.journalLineCreate).not.toHaveBeenCalled();
    expect(m.notification).not.toHaveBeenCalled();
  });

  it("exposes the closed reason and category taxonomies without exposing any cost value", async () => {
    expect(WASTAGE_REASONS).toEqual(["SPOILED", "EXPIRED", "DAMAGED_IN_STORAGE", "PREP_LOSS", "CONTAMINATED", "THEFT_OR_UNACCOUNTED", "OTHER"]);
    expect(UNIT_COST_CATEGORIES).toEqual(["FOOD", "BEVERAGE", "HOUSEKEEPING", "ENGINEERING"]);
    expect(isWastageRole("RECEIVING_CLERK")).toBe(true);
    expect(isWastageRole("LOGISTICS_COORDINATOR")).toBe(false);
  });
});
