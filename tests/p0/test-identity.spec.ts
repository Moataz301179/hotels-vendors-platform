import { describe, expect, it } from "vitest";
import { isTestIdentity, looksLikeTestSubmission } from "@/lib/v2-test-identity";

describe("test-lane guard", () => {
  it("accepts the lane's test identities", () => {
    expect(isTestIdentity("z5rt56@mail.instinct.com")).toBe(true);
    expect(isTestIdentity("admin-test@test.hotelsvendors.com")).toBe(true);
    expect(isTestIdentity("someone@example.test")).toBe(true);
  });
  it("refuses a real identity", () => {
    expect(isTestIdentity("hotelsvendors.mobile@gmail.com")).toBe(false);
    expect(isTestIdentity("reem@hotelsvendors.com")).toBe(false);
    expect(isTestIdentity(null)).toBe(false);
    expect(isTestIdentity("not-an-email")).toBe(false);
  });
  it("recognises a test submission", () => {
    expect(looksLikeTestSubmission({ name: "ZZ TEST - INSTINCT LANE 20261206 (delete me)" })).toBe(true);
    expect(looksLikeTestSubmission({ name: "Real Co", taxId: "TEST-INSTINCT-1206B" })).toBe(true);
    expect(looksLikeTestSubmission({ name: "Mero Marble General Contracting", taxId: "284-095-060" })).toBe(false);
  });
});
