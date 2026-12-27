import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The homepage solver shows an objective figure. To a visitor that figure is
   indistinguishable from demo theatre unless it can be checked — that was the
   owner's objection (2026-12-27): "meaningless demo numbers ... users can't
   verify".

   The figure now has a published certificate. These contracts keep the claim
   and the proof in step: if the run is regenerated, the published file and the
   recomputed objective must still agree, and the page must still point at it. */

const proofPath = "public/proof/solver-demo-run.json";
const proof = JSON.parse(readFileSync(proofPath, "utf8")) as {
  source: string;
  objectiveEgp: string;
  checks: number;
  certificate: {
    schema: string;
    verdict: string;
    objective_claimed_p: number;
    objective_recomputed_p: number;
    objective_match: boolean;
    violation_count: number;
  };
};

const solver = readFileSync("components/marketing/home-solver-motion.tsx", "utf8");

describe("the solver certificate is published and self-consistent", () => {
  it("exists as a public file a visitor can fetch", () => {
    expect(existsSync(proofPath)).toBe(true);
    expect(solver).toContain("/proof/solver-demo-run.json");
  });

  it("passes its own verification", () => {
    expect(proof.certificate.schema).toBe("ccp.certificate/1");
    expect(proof.certificate.verdict).toBe("PASS");
    expect(proof.certificate.violation_count).toBe(0);
  });

  it("recomputes the exact objective it claims", () => {
    expect(proof.certificate.objective_match).toBe(true);
    expect(proof.certificate.objective_recomputed_p).toBe(proof.certificate.objective_claimed_p);
  });

  it("names the run it came from, so it can be regenerated", () => {
    expect(proof.source).toContain("seed 42");
    expect(proof.source).toContain("decide --mode exact");
    expect(proof.checks).toBeGreaterThan(0);
  });
});

describe("the page states its provenance instead of implying live data", () => {
  it("states how the plan is produced, in both languages", () => {
    expect(solver).toContain('provenanceLabel: "How the plan is produced"');
    expect(solver).toContain('provenanceLabel: "كيف تُنتج الخطة"');
  });

  it("shows the bounded input pool the decision was made from", () => {
    // The engine's authority comes from the pool being declared: without it the
    // figure is a number; with it the figure is a decision.
    expect(solver).toContain("solverProof.counts.input");
    expect(solver).toContain("solverProof.offerCount");
    expect(solver).toContain("solverProof.tierCount");
    expect(solver).toContain("solverProof.checks");
    expect(solver).toContain("solverProof.certificate.gap");
  });

  it("presents the result as proved optimal, not estimated", () => {
    expect(solver).toContain("proved optimal, not estimated");
    expect(solver).toContain("مُثبتة الأمثلية لا مُقدّرة");
  });

  it("says a preset changes quantities only, never the recorded awards", () => {
    expect(solver).toContain("A preset changes quantities only");
    expect(solver).toContain("الإعداد المسبق يغيّر الكميات فقط");
  });
});
