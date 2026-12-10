import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* The primary mega-menu is not mounted on the public pages today, and that is
   exactly how it accumulated six links to pages the v2 rebuild removed. This
   guard fails the moment a menu href stops having a route behind it, so the
   menu can be mounted again without shipping 404s. */
const nav = readFileSync("components/navigation/primary-nav.tsx", "utf8");

const ROUTES = new Set([
  "/about",
  "/catalog",
  "/contact",
  "/eta-connect",
  "/hotels/join",
  "/hovin",
  "/marketplace",
  "/platform",
  "/solutions/funders",
  "/suppliers/join",
  "/walkthrough",
]);

const HOPS: Record<string, string> = {
  "/suppliers/join": "/suppliers/signup",
};

describe("primary mega-menu points only at shipped surfaces", () => {
  it("lists no href without a route or a route redirect behind it", () => {
    const hrefs = [...nav.matchAll(/\{ href: "([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(8);
    const unknown = hrefs.filter((h) => !ROUTES.has(h) && !HOPS[h]);
    expect(unknown).toEqual([]);
  });

  it("keeps no page the v2 rebuild removed", () => {
    for (const gone of ["/erp-integrations", "/ai-catalog", "/categories", "/financing", "/flow", "/fra-shield", "/eta-compliance", "/rfq"]) {
      expect(nav).not.toContain(`href: "${gone}"`);
    }
  });

  it("does not describe the product as integrated with an ERP", () => {
    const lower = nav.toLowerCase();
    for (const claim of ["erp sync", "integrated", "certified", "two-way sync"]) {
      expect(lower).not.toContain(claim);
    }
  });
});
