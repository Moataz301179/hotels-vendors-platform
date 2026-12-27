import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The design gate stops structural drift; it cannot know why a module exists.
   intent/model.json holds the reasons as checked statements, and
   scripts/guard-intent.mjs fails the build when a claim outlives its evidence
   or when an honest "missing" is quietly softened.

   This is the layer the owner asked for: something that understands what each
   module is for, not just how it looks. */

const root = process.cwd();
const model = JSON.parse(readFileSync(`${root}/intent/model.json`, "utf8")) as {
  invariants: Array<{
    id: string;
    module: string;
    reason: string;
    status: "enforced" | "partial" | "missing";
    evidence: string[];
    proof: string[];
    gap?: string;
  }>;
};

function runGate(args: string[] = []) {
  return spawnSync("node", ["scripts/guard-intent.mjs", ...args], { cwd: root, encoding: "utf8" });
}

describe("intent gate", () => {
  it("passes on the current tree", () => {
    const result = runGate();
    expect(result.stdout).toContain("intent gate: PASS");
    expect(result.status).toBe(0);
  });

  it("reports status counts as JSON for CI", () => {
    const result = runGate(["--json"]);
    const report = JSON.parse(result.stdout) as { counts: Record<string, number>; problems: unknown[] };
    expect(report.problems).toEqual([]);
    expect(report.counts.enforced).toBeGreaterThan(0);
  });

  it("gives every module a stated reason, not just a rule", () => {
    for (const invariant of model.invariants) {
      expect(invariant.reason.length, invariant.id).toBeGreaterThan(20);
      expect(invariant.module, invariant.id).toBeTruthy();
    }
  });

  it("keeps every enforced claim backed by a test that would fail", () => {
    for (const invariant of model.invariants.filter((item) => item.status === "enforced")) {
      expect(invariant.evidence.length, invariant.id).toBeGreaterThan(0);
      expect(invariant.proof.length, invariant.id).toBeGreaterThan(0);
    }
  });

  it("does not hide unfinished work behind a green status", () => {
    const open = model.invariants.filter((item) => item.status !== "enforced");
    for (const invariant of open) {
      expect(invariant.gap, `${invariant.id} must state its gap`).toBeTruthy();
    }
    // The two gaps the owner reported must stay visible until they are closed.
    const ids = model.invariants.map((item) => item.id);
    expect(ids).toContain("autopilot.monitoring");
    expect(ids).toContain("assistant.in_app");
  });
});
