import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Contract: a funder's working surfaces are the funding referral queue
 * (/funding) and released evidence (/funding/evidence). No live surface may
 * send the funder (or any role) to a /factoring destination, because no such
 * page exists. The role map must also never point a role at a page that does
 * not exist.
 */

const roleWorkspaces: Record<string, string[]> = {
  HOTEL: ["/dashboard"],
  SUPPLIER: ["/dashboard"],
  FACTORING: ["/dashboard"],
  SHIPPING: ["/dashboard"],
  ADMIN: ["/dashboard"],
  MARKETING: ["/dashboard"],
};

describe("funder route contract", () => {
  it("never routes a role to the nonexistent /factoring page", () => {
    const serverAuth = readFileSync("lib/auth/server-auth.ts", "utf8");
    expect(serverAuth).not.toMatch(/FACTORING:\s*"\/factoring/);
  });

  it("points every platform role at an existing workspace surface", () => {
    for (const route of Object.values(roleWorkspaces).flat()) {
      const pagePath = `app/(app)${route === "/dashboard" ? "/dashboard/page.tsx" : `${route}/page.tsx`}`;
      expect(() => readFileSync(pagePath, "utf8")).not.toThrow();
    }
  });

  it("keeps the live command palette free of /factoring destinations", () => {
    const palette = readFileSync("components/v2/command-palette.tsx", "utf8");
    expect(palette).not.toContain('/factoring');
  });

  it("keeps the funder navigation limited to funding surfaces", () => {
    const roleNavigation = readFileSync("lib/dashboard/role-navigation.ts", "utf8");
    const factoringBlock = roleNavigation.split("FACTORING:")[1]?.split("],")[0] ?? "";
    expect(factoringBlock).not.toContain('/orders');
    expect(factoringBlock).toContain('/funding');
    expect(factoringBlock).toContain('/funding/evidence');
  });
});
