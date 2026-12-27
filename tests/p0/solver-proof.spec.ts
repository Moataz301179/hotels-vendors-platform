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
  counts: { admitted: number; input: number; quarantined: number };
  offerCount: number;
  tierCount: number;
  certificate: {
    schema: string;
    verdict: string;
    gap: string;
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
    // The homepage link to the certificate is parked with the temporary
    // 2026-12-25 frontpage revert; the file itself stays served at /proof/.
    expect(solver).toContain("SOLVER_DEMO_RUN");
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

/* Temporary frontpage revert to 2026-12-25 (owner instruction 2026-12-27): the
   homepage provenance block is parked until the frontpage design is revisited
   after the soundness moves. The certificate itself stays public and strict —
   its figures must still be declared and recomputable, not taken on trust. */
describe("the published certificate declares its bounded input pool", () => {
  it("states how the run was produced", () => {
    expect(proof.source).toContain("decide --mode exact");
    expect(proof.counts.quarantined).toBe(0);
  });

  it("declares the pool the decision was made from", () => {
    expect(proof.counts.admitted).toBe(proof.counts.input);
    expect(proof.counts.input).toBeGreaterThan(0);
    expect(proof.offerCount).toBeGreaterThan(0);
    expect(proof.tierCount).toBeGreaterThan(0);
    expect(proof.checks).toBeGreaterThan(0);
    expect(Number(proof.certificate.gap)).toBe(0);
  });

  it("presents the result as proved optimal, not estimated", () => {
    expect(proof.certificate.verdict).toBe("PASS");
    expect(proof.certificate.objective_match).toBe(true);
  });

  it("says a preset changes quantities only, never the recorded awards", () => {
    expect(solver).toContain("A preset changes quantities only");
    expect(solver).toContain("الإعداد المسبق يغيّر الكميات فقط");
  });
});
