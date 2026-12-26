import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AUTONOMY_POLICY, assessReturn } from "@/lib/admin/autonomy";

/* The platform is meant to run without an operating team. That means the
   administrator is not the person who reviews every listing and every return —
   the machine decides inside a written policy and a person only sees the
   exceptions. These contracts pin the policy, the escalation boundary, and the
   audit trail so autonomy cannot quietly widen itself. */

const engine = readFileSync("lib/admin/autonomy.ts", "utf8");
const route = readFileSync("app/api/v2/admin/autonomy/route.ts", "utf8");

const baseReturn = {
  id: "ret_1",
  orderNumber: "HV-1001",
  reason: "DAMAGED",
  requestedQty: 2,
  amount: 400,
  orderStatus: "DELIVERED",
  createdAt: new Date("2026-12-01T00:00:00Z"),
};

describe("returns inside the policy are credited without a person", () => {
  it("approves a small return on a delivered order", () => {
    const decision = assessReturn(baseReturn);
    expect(decision.decision.action).toBe("APPROVE_RETURN");
    expect(decision.decision.reasons.join(" ")).toContain("Order was delivered.");
  });

  it("escalates when the order was not delivered", () => {
    const decision = assessReturn({ ...baseReturn, orderStatus: "IN_TRANSIT" });
    expect(decision.decision.action).toBe("ESCALATE");
    expect(decision.decision.reasons.join(" ")).toMatch(/not delivered|in transit/i);
  });

  it("escalates above the unit limit", () => {
    const decision = assessReturn({ ...baseReturn, requestedQty: AUTONOMY_POLICY.autoReturnMaxUnits + 1, amount: 100 });
    expect(decision.decision.action).toBe("ESCALATE");
    expect(decision.decision.reasons.join(" ")).toContain("exceeds");
  });

  it("escalates above the credit limit", () => {
    const decision = assessReturn({ ...baseReturn, amount: AUTONOMY_POLICY.autoReturnCreditLimitEgp + 1 });
    expect(decision.decision.action).toBe("ESCALATE");
    expect(decision.decision.reasons.join(" ")).toContain("EGP");
  });
});

describe("listing publication is evidence-gated, not note-gated", () => {
  it("records a reason for every escalation instead of asking for prose", () => {
    expect(engine).toContain('reasons.push("Supplier is not verified.")');
    expect(engine).toContain('reasons.push("No product image is recorded.")');
    expect(engine).toContain("Source page is on ");
    // The reviewer's free-text note is not the mechanism any more.
    expect(engine).not.toContain("reviewNote");
  });

  it("requires the supplier's own domain for the source page", () => {
    expect(engine).toContain("AUTONOMY_POLICY.catalogRequiresSourceOnSupplierDomain");
    expect(engine).toContain("sourceHost !== supplierHost");
  });

  it("refuses to publish a duplicate active SKU", () => {
    expect(engine).toContain("An active listing with this SKU already exists.");
  });

  it("never destroys a submission it cannot publish — it escalates", () => {
    expect(engine).not.toContain('action: "REJECT"');
    expect(engine).not.toContain("DISCONTINUED");
    expect(engine).toContain("it never rejects a record a person has not seen");
  });
});

describe("autonomy writes an auditable record", () => {
  it("is administrator-only on both read and apply", () => {
    const guards = route.match(/actor\.platformRole !== "ADMIN"/g) ?? [];
    expect(guards).toHaveLength(2);
    expect(route).toContain("applyAutonomy");
    expect(route).toContain("assessAutonomy");
  });

  it("logs every applied decision with the rule that fired", () => {
    const auditWrites = engine.match(/actionType: "AUTO_APPROVE"/g) ?? [];
    expect(auditWrites.length).toBeGreaterThanOrEqual(2);
    expect(engine).toContain("changes: { policy:");
  });

  it("never touches an escalated record", () => {
    expect(engine).toContain('if (candidate.decision.action === "ESCALATE") continue;');
  });

  it("re-reads the record before writing, so a concurrent decision wins", () => {
    expect(engine).toContain('if (!product || product.status !== "INACTIVE") continue;');
    expect(engine).toContain('if (!row || row.status !== "REQUESTED") continue;');
  });

  it("keeps the threshold in one place", () => {
    expect(AUTONOMY_POLICY.autoReturnCreditLimitEgp).toBe(2500);
    expect(AUTONOMY_POLICY.autoReturnMaxUnits).toBe(5);
  });
});
