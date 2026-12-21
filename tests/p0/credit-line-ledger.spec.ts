import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  lock: vi.fn(),
  findReservation: vi.fn(),
  createReservation: vi.fn(),
  updateReservation: vi.fn(),
  aggregateReservations: vi.fn(),
  findLines: vi.fn(),
  findAnyLine: vi.fn(),
  appendAudit: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/audit/tamper-proof", () => ({ appendAuditEntry: m.appendAudit }));

import { releaseCredit, reserveCredit } from "@/lib/accounting/credit-line";

const facility = (overrides: Record<string, unknown> = {}) => ({
  id: "line-a",
  limit: 1_000,
  used: 0,
  status: "ACTIVE",
  validFrom: new Date("2026-01-01T00:00:00Z"),
  validTo: new Date("2027-01-01T00:00:00Z"),
  ...overrides,
});

const tx = {
  $executeRaw: m.lock,
  creditReservation: {
    findUnique: m.findReservation,
    create: m.createReservation,
    update: m.updateReservation,
    aggregate: m.aggregateReservations,
  },
  creditLine: { findMany: m.findLines, findFirst: m.findAnyLine },
} as never;

const reserve = (amount: number, orderId = "order-a") => reserveCredit(tx, {
  tenantId: "hotel-tenant",
  hotelId: "hotel-a",
  amount,
  orderId,
  actorId: "approver-a",
  actorRole: "HOTEL",
});

beforeEach(() => {
  vi.clearAllMocks();
  m.lock.mockResolvedValue(1);
  m.findReservation.mockResolvedValue(null);
  m.findLines.mockResolvedValue([facility()]);
  m.findAnyLine.mockResolvedValue(null);
  m.aggregateReservations.mockResolvedValue({ _sum: { amount: null, releasedAmount: null } });
  m.createReservation.mockResolvedValue({ id: "reservation-a" });
  m.updateReservation.mockResolvedValue({ id: "reservation-a" });
  m.appendAudit.mockResolvedValue("audit-a");
});

afterEach(() => vi.resetAllMocks());

describe("per-order credit commitment ledger", () => {
  it("creates one reservation inside the caller transaction", async () => {
    await expect(reserve(250)).resolves.toMatchObject({
      reserved: true,
      idempotent: false,
      reservationId: "reservation-a",
      usedAfter: 250,
      limit: 1_000,
    });
    expect(m.lock).toHaveBeenCalledTimes(2);
    expect(m.createReservation).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ orderId: "order-a", amount: 250, status: "ACTIVE" }),
    }));
  });

  it("locks the shared facility before the per-order key", async () => {
    await reserve(250);
    const firstArgs = m.lock.mock.calls[0];
    const secondArgs = m.lock.mock.calls[1];
    expect(String(firstArgs[0])).toContain("hashtextextended");
    expect(firstArgs[1]).toContain("credit-line:hotel-tenant:hotel-a");
    expect(secondArgs[1]).toBe("order-a");
  });

  it("returns the existing reservation on retry without double-reserving", async () => {
    m.findReservation.mockResolvedValue({
      id: "reservation-existing",
      tenantId: "hotel-tenant",
      hotelId: "hotel-a",
      amount: 250,
      releasedAmount: 0,
      status: "ACTIVE",
    });
    m.aggregateReservations.mockResolvedValue({ _sum: { amount: 250, releasedAmount: 0 } });

    await expect(reserve(250)).resolves.toMatchObject({
      reserved: true,
      idempotent: true,
      reservationId: "reservation-existing",
      usedAfter: 250,
    });
    expect(m.createReservation).not.toHaveBeenCalled();
  });

  it("blocks an over-limit commitment", async () => {
    m.aggregateReservations.mockResolvedValue({ _sum: { amount: 900, releasedAmount: 0 } });
    await expect(reserve(101)).rejects.toThrow("CREDIT_LINE_EXCEEDED");
    expect(m.createReservation).not.toHaveBeenCalled();
  });

  it("sums active facility periods and rejects a suspended-only facility", async () => {
    m.findLines.mockResolvedValue([
      facility({ id: "line-a", limit: 1_000 }),
      facility({ id: "line-b", limit: 500, validTo: new Date("2026-07-01T00:00:00Z") }),
    ]);
    m.aggregateReservations.mockResolvedValue({ _sum: { amount: 1_200, releasedAmount: 0 } });
    await expect(reserve(250)).resolves.toMatchObject({ limit: 1_500, usedAfter: 1_450 });

    m.findLines.mockResolvedValue([]);
    m.findAnyLine.mockResolvedValue({ id: "suspended" });
    await expect(reserve(1)).rejects.toThrow("CREDIT_LINE_INACTIVE");
  });

  it("releases exactly the unreleased amount and audits it in the same transaction", async () => {
    m.findReservation.mockResolvedValue({
      id: "reservation-a",
      tenantId: "hotel-tenant",
      hotelId: "hotel-a",
      amount: 250,
      releasedAmount: 100,
      status: "ACTIVE",
    });

    await expect(releaseCredit(tx, {
      tenantId: "hotel-tenant",
      hotelId: "hotel-a",
      orderId: "order-a",
      actorId: "approver-a",
      actorRole: "HOTEL",
      reason: "REJECTED",
    })).resolves.toEqual({ released: true, amount: 150, reservationId: "reservation-a" });

    expect(m.updateReservation).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "reservation-a" },
      data: expect.objectContaining({ releasedAmount: { increment: 150 }, status: "RELEASED" }),
    }));
    expect(m.appendAudit).toHaveBeenCalledWith(expect.objectContaining({
      actionType: "CREDIT_APPLIED",
      changes: expect.objectContaining({ orderId: "order-a", released: 150, reason: "REJECTED" }),
    }), tx);
  });

  it("does not release twice", async () => {
    m.findReservation.mockResolvedValue({
      id: "reservation-a",
      tenantId: "hotel-tenant",
      hotelId: "hotel-a",
      amount: 250,
      releasedAmount: 250,
      status: "RELEASED",
    });
    await expect(releaseCredit(tx, {
      tenantId: "hotel-tenant",
      hotelId: "hotel-a",
      orderId: "order-a",
      actorId: "approver-a",
      actorRole: "HOTEL",
      reason: "CANCELLED",
    })).resolves.toEqual({ released: false, amount: 0, reservationId: "reservation-a" });
    expect(m.updateReservation).not.toHaveBeenCalled();
    expect(m.appendAudit).not.toHaveBeenCalled();
  });
});
