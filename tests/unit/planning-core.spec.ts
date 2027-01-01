import { describe, expect, it } from "vitest";
import { artefactHash, sha256Hex, stableStringify } from "@/lib/planning/hash";
import {
  AUTHORITIES_FOR_ARTEFACT,
  AUTHORITY_PERMISSION,
  PLANNING_PERMISSIONS,
  checkApprovalGate,
  isLineImmutable,
  validateDirectiveAllocations,
  validateScheduleAgainstAllocation,
} from "@/lib/planning/rules";

describe("planning · deterministic hashing", () => {
  it("stableStringify sorts keys so equal payloads hash identically", () => {
    expect(stableStringify({ b: 1, a: 2 })).toBe(stableStringify({ a: 2, b: 1 }));
    expect(sha256Hex("x")).toHaveLength(64);
  });

  it("chains child hashes to the parent hash", () => {
    const payload = { category: "F_AND_B", budget: 5000 };
    const a = artefactHash("CATEGORY_ALLOCATION", payload, "parent-a");
    const b = artefactHash("CATEGORY_ALLOCATION", payload, "parent-b");
    expect(a).not.toBe(b);
    expect(a).toBe(artefactHash("CATEGORY_ALLOCATION", { budget: 5000, category: "F_AND_B" }, "parent-a"));
  });
});

describe("planning · hierarchy limits", () => {
  it("accepts allocations within the directive envelope", () => {
    expect(validateDirectiveAllocations({ budgetEnvelope: 1000 }, [
      { category: "F_AND_B", budget: 600 },
      { category: "CONSUMABLES", budget: 400 },
    ])).toEqual({ ok: true });
  });

  it("rejects allocations above the envelope or with duplicate categories", () => {
    const over = validateDirectiveAllocations({ budgetEnvelope: 1000 }, [
      { category: "F_AND_B", budget: 1200 },
    ]);
    expect(over.ok).toBe(false);
    const dup = validateDirectiveAllocations({ budgetEnvelope: 1000 }, [
      { category: "F_AND_B", budget: 100 },
      { category: "F_AND_B", budget: 100 },
    ]);
    expect(dup.ok).toBe(false);
  });

  it("rejects a schedule whose lines exceed the category allocation", () => {
    expect(validateScheduleAgainstAllocation({ category: "F_AND_B", budget: 100 }, [
      { quantity: 2, unitPrice: 40 },
    ]).ok).toBe(true);
    const over = validateScheduleAgainstAllocation({ category: "F_AND_B", budget: 100 }, [
      { quantity: 3, unitPrice: 40 },
    ]);
    expect(over.ok).toBe(false);
  });
});

describe("planning · immutable lines and approval gates", () => {
  it("locks CONFIRMED, IN_TRANSIT and DELIVERED lines", () => {
    for (const status of ["CONFIRMED", "IN_TRANSIT", "DELIVERED"] as const) {
      expect(isLineImmutable({ status })).toBe(true);
    }
    expect(isLineImmutable({ status: "PROPOSED" })).toBe(false);
    expect(isLineImmutable({ status: "APPROVED", immutableAt: new Date() })).toBe(true);
  });

  it("requires a VERIFIED verdict and four-eyes separation", () => {
    const base = {
      artefactType: "DIRECTIVE",
      authority: "FINANCE_DIRECTIVE" as const,
      latestVerdict: "VERIFIED" as const,
      actorId: "finance-1",
      createdById: "solver-1",
    };
    expect(checkApprovalGate(base)).toEqual({ ok: true });
    expect(checkApprovalGate({ ...base, latestVerdict: "FLAGGED" }).ok).toBe(false);
    expect(checkApprovalGate({ ...base, latestVerdict: null }).ok).toBe(false);
    expect(checkApprovalGate({ ...base, actorId: "solver-1" }).ok).toBe(false);
    expect(checkApprovalGate({ ...base, authority: "FINANCE_SCHEDULE" as never }).ok).toBe(false);
  });

  it("keeps the five planning permissions and distinct authorities", () => {
    expect(Object.values(PLANNING_PERMISSIONS)).toEqual([
      "planning:propose",
      "planning:verify",
      "planning:approve_directive",
      "planning:approve_schedule",
      "planning:supervise",
    ]);
    expect(AUTHORITY_PERMISSION.FINANCE_DIRECTIVE).toBe("planning:approve_directive");
    expect(AUTHORITY_PERMISSION.FINANCE_SCHEDULE).toBe("planning:approve_schedule");
    expect(AUTHORITIES_FOR_ARTEFACT.SCHEDULE).toEqual(["FINANCE_SCHEDULE"]);
    expect(AUTHORITIES_FOR_ARTEFACT.DIRECTIVE).not.toContain("FINANCE_SCHEDULE");
  });
});
