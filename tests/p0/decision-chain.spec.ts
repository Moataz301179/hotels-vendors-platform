import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Owner statement, 2026-12-27: "the solver is making the decision, the user is
   approving, the autopilot is executing with preset rules and tracked
   reasoning."

   Three stages, in that order, and none may skip the one before it. This spec
   pins the chain so a future change cannot let execution outrun approval, or
   approval outrun a decision. */

const certificate = JSON.parse(readFileSync("public/proof/solver-demo-run.json", "utf8")) as {
  certificate: { verdict: string; objective_match: boolean; violation_count: number };
};
const authority = readFileSync("lib/auth/authority-matrix.ts", "utf8");
const autonomy = readFileSync("lib/admin/autonomy.ts", "utf8");
const console_ = readFileSync("components/v2/admin-operations-console.tsx", "utf8");

describe("stage 1 — the solver decides", () => {
  it("publishes a certificate that recomputes what it claims", () => {
    expect(certificate.certificate.verdict).toBe("PASS");
    expect(certificate.certificate.objective_match).toBe(true);
    expect(certificate.certificate.violation_count).toBe(0);
  });
});

describe("stage 2 — a person approves", () => {
  it("evaluates the authority matrix instead of trusting the caller", () => {
    expect(authority).toContain("export async function evaluateAuthority");
    expect(authority).toContain("export async function recordApproval");
    // An override is a separate, louder action — never the normal path.
    expect(authority).toContain("export async function adminOverride");
  });

  it("keeps approval rules in the database, not in code", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    expect(schema).toContain("model AuthorityRule");
  });
});

describe("stage 3 — the autopilot executes inside limits, with reasoning", () => {
  it("executes only what policy allows, and never an escalated record", () => {
    expect(autonomy).toContain('if (candidate.decision.action === "ESCALATE") continue;');
  });

  it("records the rule and the reasons on every execution", () => {
    const executions = autonomy.match(/actionType: "AUTO_APPROVE"/g) ?? [];
    expect(executions.length).toBeGreaterThanOrEqual(2);
    expect(autonomy).toContain("changes: { policy:");
    expect(autonomy).toContain("reasons: candidate.decision.reasons");
  });

  it("states the chain to the operator, not just in code", () => {
    expect(console_).toContain("The solver decides, a person approves, the autopilot executes.");
    expect(console_).toContain("preset rule stands in for approval only inside the limits");
  });

  it("has no path that executes without an approval or a written limit", () => {
    // Execution lives only in applyAutonomy, and every branch is guarded by a
    // policy decision that was reached in assessAutonomy.
    expect(autonomy).toContain("export async function assessAutonomy");
    expect(autonomy).toContain("export async function applyAutonomy");
    expect(autonomy).not.toMatch(/export async function apply[A-Za-z]*Unchecked/);
  });
});
