import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The owner kept finding the missing sector factors himself — FX, inflation,
   savings baseline. Every other gate checks what someone encoded; this one
   checks what hospitality procurement requires, and prints what is absent so
   the gap is named by the system rather than discovered by the owner. */

const root = process.cwd();

function runGate(args: string[] = []) {
  return spawnSync("node", ["scripts/guard-domain.mjs", ...args], { cwd: root, encoding: "utf8" });
}

describe("domain gate", () => {
  it("passes on the current tree", () => {
    const result = runGate();
    expect(result.stdout).toContain("domain gate: PASS");
    expect(result.status).toBe(0);
  });

  it("names every absent sector factor in the build output", () => {
    const report = JSON.parse(runGate(["--json"]).stdout) as { counts: Record<string, number>; absent: Array<{ id: string }> };
    expect(report.absent.length).toBe(report.counts.absent);
    expect(report.absent.length).toBeGreaterThan(0);
    // The three the owner raised must stay visible until they are modelled.
    const ids = report.absent.map((item) => item.id);
    expect(ids).toContain("currency.fx");
    expect(ids).toContain("inflation.index");
    expect(ids).toContain("savings.baseline");
  });

  it("cannot drop a modelled factor silently", () => {
    const register = JSON.parse(readFileSync(`${root}/domain/factors.json`, "utf8")) as {
      factors: Array<{ id: string; status: string; evidence?: string[]; excludedReason?: string; note?: string }>;
    };
    for (const factor of register.factors.filter((f) => f.status === "modelled")) {
      expect(factor.evidence?.length, factor.id).toBeGreaterThan(0);
    }
    for (const factor of register.factors.filter((f) => f.status === "excluded")) {
      expect(factor.excludedReason, factor.id).toBeTruthy();
    }
    for (const factor of register.factors.filter((f) => f.status === "absent")) {
      expect(factor.note, factor.id).toBeTruthy();
    }
  });

  it("runs as part of the build", () => {
    const pkg = JSON.parse(readFileSync(`${root}/package.json`, "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts.postbuild).toContain("guard-domain.mjs");
  });
});
