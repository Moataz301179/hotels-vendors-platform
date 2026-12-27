import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Owner instruction, repeated across many sessions: "we need to present what
   the customer wants not what we can do". Every rewrite drifted back to
   capability language because nothing stopped it.

   This gate keeps the subject of a customer sentence on the reader's outcome,
   and refuses a file that starts talking about us more than its recorded
   baseline. The baseline is a ratchet and may only shrink. */

const root = process.cwd();

function runGate(args: string[] = []) {
  return spawnSync("node", ["scripts/guard-copy.mjs", ...args], { cwd: root, encoding: "utf8" });
}

describe("copy gate", () => {
  it("passes on the current tree", () => {
    const result = runGate();
    expect(result.stdout).toContain("copy gate: PASS");
    expect(result.status).toBe(0);
  });

  it("reports findings as JSON so CI can read them", () => {
    const result = runGate(["--json"]);
    const report = JSON.parse(result.stdout) as { total: number; regressions: unknown[] };
    expect(report.regressions).toEqual([]);
    expect(typeof report.total).toBe("number");
  });

  it("keeps a baseline that may only shrink", () => {
    const baseline = JSON.parse(readFileSync(`${root}/copy-gate.baseline.json`, "utf8")) as { counts: Record<string, number> };
    const total = Object.values(baseline.counts).reduce((sum, n) => sum + n, 0);
    // Recorded when the gate was introduced; a larger number means capability
    // language crept back onto customer pages.
    expect(total).toBeLessThanOrEqual(7);
  });

  it("names the four failures it refuses", () => {
    const gate = readFileSync(`${root}/scripts/guard-copy.mjs`, "utf8");
    expect(gate).toContain("we-as-subject");
    expect(gate).toContain("our-as-subject");
    expect(gate).toContain("solution-ese");
    expect(gate).toContain("internal-vocabulary");
  });

  it("runs as part of the build", () => {
    const pkg = JSON.parse(readFileSync(`${root}/package.json`, "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts.postbuild).toContain("guard-copy.mjs");
  });
});
