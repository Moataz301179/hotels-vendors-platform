import { describe, expect, it } from "vitest";
import { CURRENT_SERIES_START, splitPending } from "../../scripts/db/migration-series.mjs";

const december = [
  "20261203132500_supplier_fee_and_order_fee",
  "20261203160000_supplier_verification_review",
  "20261203170000_supplier_stock_prices",
  "20261204000100_funder_network_licence",
  "20261204000200_supplier_accepted_funder_workflow",
  "20261219100000_supplier_fee_snapshot",
  "20261219120000_receiving_temperature_and_gps",
];

describe("migrate-via-client pending split", () => {
  it("executes the December migrations when the schema exists but history is missing", () => {
    const pending = ["20260501082822_init", "20261117020000_logistics_provider_credential", ...december];
    const { baseline, remaining } = splitPending(pending, true);
    for (const name of december) {
      expect(remaining).toContain(name);
      expect(baseline).not.toContain(name);
    }
    expect(baseline).toContain("20260501082822_init");
    expect(remaining).toContain("20261117020000_logistics_provider_credential");
  });

  it("baselines only migrations older than the current series", () => {
    const { baseline, remaining } = splitPending(
      ["20260101000000_old", "20261120120000_funder_readiness_check", ...december],
      true,
    );
    expect(baseline).toEqual(["20260101000000_old"]);
    expect(remaining).toEqual(["20261120120000_funder_readiness_check", ...december]);
    expect(CURRENT_SERIES_START).toBe("20261117");
  });

  it("replays everything on a database with no schema and no history", () => {
    const pending = ["20260501082822_init", ...december];
    const { baseline, remaining } = splitPending(pending, false);
    expect(baseline).toEqual([]);
    expect(remaining).toEqual([...pending].sort());
  });
});
