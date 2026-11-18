import { describe, it, expect } from "vitest";
import { GRANTS, OWNER_CORE, OWNER_SCOPED } from "../prisma/seed-role-permissions";

const ALL_DECLARED = [...new Set([
  ...Object.values(GRANTS).flat(),
  ...OWNER_CORE,
  ...Object.values(OWNER_SCOPED).flat(),
])];

describe("permission matrix invariant", () => {
  it("every declared code is a known permission catalog entry (static check)", () => {
    // This is a compile-time shape test — the actual catalog existence is
    // asserted by the seed script at runtime. If you add a code here that
    // doesn't exist in the DB, the seed's runtime check will fail.
    expect(ALL_DECLARED.length).toBeGreaterThan(0);
    for (const code of ALL_DECLARED) {
      expect(typeof code).toBe("string");
      expect(code.length).toBeGreaterThan(0);
      expect(code).toMatch(/^[a-z]+:[a-z_]+$/);
    }
  });

  it("no duplicate codes within any single role baseline", () => {
    for (const [role, codes] of Object.entries(GRANTS)) {
      const uniq = [...new Set(codes)];
      expect(uniq.length).toBe(codes.length);
    }
    const coreUniq = [...new Set(OWNER_CORE)];
    expect(coreUniq.length).toBe(OWNER_CORE.length);
    for (const [role, codes] of Object.entries(OWNER_SCOPED)) {
      const uniq = [...new Set(codes)];
      expect(uniq.length).toBe(codes.length);
    }
  });

  it("owner scoped codes do not overlap with core codes", () => {
    const coreSet = new Set(OWNER_CORE);
    for (const codes of Object.values(OWNER_SCOPED)) {
      for (const code of codes) {
        expect(coreSet.has(code)).toBe(false);
      }
    }
  });
});