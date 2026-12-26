import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The design gate exists because the same defect was found by hand on a
   different surface every week: each operational screen invented its own
   table, header and empty state. The palette guard already fails a build for a
   stray colour; this fails a build for invented structure.

   These tests keep the gate honest: it must pass on the current tree, it must
   refuse new violations, and the allowlist must only ever shrink. */

const root = process.cwd();
const allowlistPath = `${root}/design-gate.allowlist.json`;

function runGate(args: string[] = []) {
  return spawnSync("node", ["scripts/guard-surfaces.mjs", ...args], { cwd: root, encoding: "utf8" });
}

describe("design gate", () => {
  it("passes on the current tree", () => {
    const result = runGate();
    expect(result.stderr).not.toContain("FAIL");
    expect(result.status).toBe(0);
  });

  it("reports the migration state as JSON for CI", () => {
    const result = runGate(["--json"]);
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout) as { migrated: number; migrating: number; violations: unknown[]; stale: unknown[] };
    expect(report.violations).toEqual([]);
    expect(report.stale).toEqual([]);
    expect(report.migrated).toBeGreaterThan(0);
  });

  it("refuses a surface that invents its own record table", () => {
    const probe = `${root}/components/v2/__gate-probe.spec.tsx`;
    spawnSync("sh", ["-c", `printf 'export function P(){return <table><tbody><tr><td>x</td></tr></tbody></table>}\\n' > ${probe}`]);
    try {
      const result = runGate();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("renders its own <table> instead of OpsTable");
    } finally {
      spawnSync("sh", ["-c", `rm -f ${probe}`]);
    }
  });

  it("keeps the allowlist a ratchet, not a dumping ground", () => {
    const allowlist = JSON.parse(readFileSync(allowlistPath, "utf8")) as { sanctioned: string[]; migrating: string[] };
    // Sanctioned primitives are the only place structure may live.
    expect(allowlist.sanctioned).toContain("components/ops/primitives.tsx");
    // The migration list is a debt register: it must not grow silently past the
    // point it was created, and entries must disappear as files are migrated.
    expect(allowlist.migrating.length).toBeLessThanOrEqual(30);
    expect(allowlist.migrating).not.toContain("components/v2/orders-client.tsx");
    expect(allowlist.migrating).not.toContain("components/v2/invoices-client.tsx");
  });
});
