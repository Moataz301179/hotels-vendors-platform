import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decideVerification, type VerificationCheck } from "@/lib/suppliers/verification-tools";

/* Owner direction 2026-12-26: supplier verification is performed by tools
   against evidence, not by an administrator approving a row. The administrator
   keeps authority over the account — suspend, reinstate, remove — and that
   authority can never grant verification. These contracts pin both halves. */

const pass = (id: VerificationCheck["id"]): VerificationCheck => ({ id, label: id, state: "PASS", evidence: "ok" });
const state = (id: VerificationCheck["id"], value: VerificationCheck["state"]): VerificationCheck => ({ id, label: id, state: value, evidence: "e" });

const all = (): VerificationCheck[] => [
  pass("tax_id"), pass("commercial_reg"), pass("legal_name"), pass("website"), pass("contact"), pass("documents"),
];

describe("verification outcome follows the evidence", () => {
  it("verifies only when every check passed", () => {
    expect(decideVerification(all()).decision).toBe("VERIFIED");
  });

  it("rejects a malformed tax identity", () => {
    const checks = all().map((check) => (check.id === "tax_id" ? state("tax_id", "FAIL") : check));
    expect(decideVerification(checks).decision).toBe("REJECTED");
  });

  it("rejects a missing commercial registration", () => {
    const checks = all().map((check) => (check.id === "commercial_reg" ? state("commercial_reg", "FAIL") : check));
    expect(decideVerification(checks).decision).toBe("REJECTED");
  });

  it("escalates when the website cannot be reached", () => {
    const checks = all().map((check) => (check.id === "website" ? state("website", "UNKNOWN") : check));
    const outcome = decideVerification(checks);
    expect(outcome.decision).toBe("ESCALATE");
    expect(outcome.summary).toContain("could not conclude");
  });

  it("escalates when no document is on file", () => {
    const checks = all().map((check) => (check.id === "documents" ? state("documents", "UNKNOWN") : check));
    expect(decideVerification(checks).decision).toBe("ESCALATE");
  });

  it("never passes an unknown as a success", () => {
    for (const id of ["legal_name", "website", "contact", "documents"] as const) {
      const checks = all().map((check) => (check.id === id ? state(id, "UNKNOWN") : check));
      expect(decideVerification(checks).decision).not.toBe("VERIFIED");
    }
  });
});

describe("the tools read evidence, not declarations", () => {
  const tools = readFileSync("lib/suppliers/verification-tools.ts", "utf8");

  it("checks the nine-digit Egyptian taxpayer form", () => {
    expect(tools).toContain("const EGYPT_TAX_ID = /^\\d{9}$/;");
  });

  it("fetches the supplier's own website over the network", () => {
    expect(tools).toContain("await fetch(url");
    expect(tools).toContain("FETCH_TIMEOUT_MS");
    expect(tools).toContain("does not name the supplier or its tax number");
  });

  it("reads documents from audit records rather than a flag", () => {
    expect(tools).toContain("prisma.supplierAudit.count");
  });
});

describe("administrator authority is suspension and removal, never verification", () => {
  const authority = readFileSync("app/api/v2/admin/suppliers/[id]/authority/route.ts", "utf8");
  const verify = readFileSync("app/api/v2/admin/suppliers/[id]/verify/route.ts", "utf8");
  const ui = readFileSync("components/v2/admin-operations-console.tsx", "utf8");

  it("is ADMIN-only on both routes", () => {
    expect(authority).toContain('actor.platformRole !== "ADMIN"');
    expect(verify).toContain('actor.platformRole !== "ADMIN"');
  });

  it("requires a written reason of at least ten characters", () => {
    expect(authority).toContain("min(10)");
    expect(authority).toContain("reason");
  });

  it("reinstating an account does not verify it", () => {
    expect(authority).toContain('action === "REINSTATE"');
    // The reinstate branch sets status only; isVerified is never set true here.
    const reinstate = authority.slice(authority.indexOf('action === "REINSTATE"'), authority.indexOf(": { status: \"SUSPENDED\""));
    expect(reinstate).not.toContain("isVerified: true");
  });

  it("removing an account is a soft delete that also blocks trading", () => {
    expect(authority).toContain("deletedAt: now");
    expect(authority).toContain("isVerified: false");
    expect(authority).toContain('verificationStatus: "REJECTED"');
  });

  it("records every authority action in the audit log", () => {
    expect(authority).toContain('actionType: "ADMIN_OVERRIDE"');
    expect(authority).toContain("changes: {");
  });

  it("the verify route writes the tool evidence into the record", () => {
    expect(verify).toContain("runVerificationTools");
    expect(verify).toContain('verificationDecidedBy: "verification-tools"');
    expect(verify).toContain("checks: outcome.checks");
  });

  it("offers the operator tools and authority, not an approve button", () => {
    expect(ui).toContain("Verify with tools");
    expect(ui).toContain("Suspend");
    expect(ui).toContain("Reinstate");
    expect(ui).toContain("Remove");
    expect(ui).not.toContain("Approve supplier");
  });
});
