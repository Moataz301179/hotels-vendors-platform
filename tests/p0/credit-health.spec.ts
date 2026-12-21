import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  lines: vi.fn(),
  reservations: vi.fn(),
  schedules: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    creditLine: { findMany: m.lines },
    creditReservation: { aggregate: m.reservations },
    schedule: { count: m.schedules },
  },
}));

import { assessCreditHealth, assertNoOverdueSchedules } from "@/lib/accounting/credit-health";

const now = new Date("2026-12-21T00:00:00Z");
const funder = { limit: 100_000, used: 2_000, available: 98_000, lastSyncedAt: new Date("2026-12-20T00:00:00Z"), source: "MOCK_FUNDER_API" };

beforeEach(() => {
  vi.clearAllMocks();
  m.lines.mockResolvedValue([{ limit: 100_000, used: 0 }]);
  m.reservations.mockResolvedValue({ _sum: { amount: 2_000, releasedAmount: 0 } });
  m.schedules.mockResolvedValue(0);
});

describe("credit health and overdue guards", () => {
  it("accepts a fresh funder balance within tolerance", async () => {
    await expect(assessCreditHealth({ tenantId: "hotel-tenant", hotelId: "hotel-a", funder, now })).resolves.toMatchObject({ ok: true, drift: 0 });
  });

  it("raises drift without overwriting either balance", async () => {
    m.reservations.mockResolvedValue({ _sum: { amount: 2_500, releasedAmount: 0 } });
    await expect(assessCreditHealth({ tenantId: "hotel-tenant", hotelId: "hotel-a", funder, now })).resolves.toMatchObject({ ok: false, code: "HV_FUNDER_BALANCE_DRIFT", drift: 500 });
  });

  it("refuses stale funder data before comparing balances", async () => {
    const stale = { ...funder, lastSyncedAt: new Date("2026-12-01T00:00:00Z") };
    await expect(assessCreditHealth({ tenantId: "hotel-tenant", hotelId: "hotel-a", funder: stale, now })).resolves.toMatchObject({ ok: false, code: "FUNDER_DATA_STALE" });
    expect(m.lines).not.toHaveBeenCalled();
  });

  it("blocks new purchases when a schedule is overdue", async () => {
    m.schedules.mockResolvedValue(1);
    await expect(assertNoOverdueSchedules({ tenantId: "hotel-tenant", hotelId: "hotel-a", now })).rejects.toThrow("OVERDUE_CREDIT_SCHEDULE");
  });
});
