import { describe, expect, it } from "vitest";

import { computeOrderCommission } from "@/lib/fintech/order-commission";

describe("historical marketplace commission read model (no new charges)", () => {
  it("reproduces the stored arithmetic for historical rows", () => {
    expect(computeOrderCommission(100_000, 0.025)).toEqual({ rate: 0.025, grossAmount: 100_000, commission: 2_500, netAmount: 97_500 });
    expect(computeOrderCommission(1_234.57, 0.025).commission).toBe(30.86);
  });

  it("rejects non-finite or negative gross amounts", () => {
    expect(() => computeOrderCommission(-5, 0.025)).toThrow("INVALID_GROSS_AMOUNT");
    expect(() => computeOrderCommission(Number.NaN, 0.025)).toThrow("INVALID_GROSS_AMOUNT");
  });
});
