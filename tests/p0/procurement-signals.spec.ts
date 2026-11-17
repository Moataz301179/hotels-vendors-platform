import { describe, expect, it } from "vitest";

import { buildProcurementSignals, type SpendRow } from "@/lib/intelligence/procurement-signals";
import { computeCreditUsedFromLedger, type TxnSum } from "@/lib/finance/credit-ledger";

function rows(entries: [number, number, string, number][]): SpendRow[] {
  return entries.map(([year, month, category, amount]) => ({ year, month, category, amount, records: 2 }));
}

describe("procurement signals", () => {
  const today = new Date(Date.UTC(2026, 10, 17)); // 2026-11-17, ~17 of 30 days elapsed

  it("produces a reorder signal when monthly pace falls behind a steady pattern", () => {
    const result = buildProcurementSignals(
      rows([
        [2026, 8, "FOOD_BEVERAGE", 100_000],
        [2026, 9, "FOOD_BEVERAGE", 100_000],
        [2026, 10, "FOOD_BEVERAGE", 100_000],
        [2026, 11, "FOOD_BEVERAGE", 5_000],
      ]),
      today,
    );
    expect(result.signals).toHaveLength(1);
    expect(result.signals[0]).toMatchObject({ kind: "REORDER_WINDOW", category: "FOOD_BEVERAGE", confidence: "HIGH" });
    expect(result.signals[0].basis).toContain("3 trailing months");
  });

  it("produces an unusual-spend signal when the month is an outlier", () => {
    const result = buildProcurementSignals(
      rows([
        [2026, 8, "FOOD_BEVERAGE", 40_000],
        [2026, 9, "FOOD_BEVERAGE", 40_000],
        [2026, 10, "FOOD_BEVERAGE", 40_000],
        [2026, 11, "FOOD_BEVERAGE", 200_000],
      ]),
      today,
    );
    expect(result.signals.map((signal) => signal.kind)).toContain("UNUSUAL_SPEND");
  });

  it("stays silent with fewer than two trailing months — no invented data", () => {
    const result = buildProcurementSignals(rows([[2026, 11, "FOOD_BEVERAGE", 50_000]]), today);
    expect(result.signals).toHaveLength(0);
    expect(result.basisDescription).toMatch(/at least two recorded trailing months/);
  });

  it("ignores non-positive rows and reports what it considered", () => {
    const result = buildProcurementSignals(
      rows([
        [2026, 9, "FOOD_BEVERAGE", 0],
        [2026, 10, "FOOD_BEVERAGE", 10_000],
      ]),
      today,
    );
    expect(result.signals).toHaveLength(0);
    expect(result.monthsConsidered).toBe(1);
  });
});

describe("credit ledger recompute", () => {
  const s = (type: TxnSum["type"], amount: number): TxnSum => ({ type, _sum: { amount } });

  it("derives drawdown: draws and advances increase, repays and collections decrease", () => {
    const used = computeCreditUsedFromLedger([
      s("CREDIT_DRAW", 120_000),
      s("FACTORING_ADVANCE", 50_000),
      s("CREDIT_REPAY", 20_000),
      s("FACTORING_COLLECTION", 30_000),
    ]);
    expect(used).toBe(120_000);
  });

  it("counts adjustments by sign", () => {
    const used = computeCreditUsedFromLedger([
      s("CREDIT_DRAW", 60_000),
      s("ADJUSTMENT", -5_000),
    ]);
    expect(used).toBe(55_000);
  });

  it("tolerates missing amounts as zero", () => {
    expect(computeCreditUsedFromLedger([{ type: "CREDIT_DRAW", _sum: { amount: null } }])).toBe(0);
  });
});
