import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The solutions pages are route wrappers over ported components; the honesty copy
// lives in the component that renders the page.
const carriers = readFileSync("components/marketing/company-pages/carriers-page.tsx", "utf8");
const funders = readFileSync("components/marketing/company-pages/funders-page.tsx", "utf8");
const carriersRoute = readFileSync("app/(marketing)/solutions/carriers/page.tsx", "utf8");
const fundersRoute = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const about = readFileSync("app/(marketing)/about/page.tsx", "utf8");

describe("carriers and funders solutions honesty", () => {
  it("states what the carrier portal builds today without claiming live courier booking", () => {
    expect(carriersRoute).toContain("CarriersPage");
    expect(carriers).toContain("Live courier booking is not switched on.");
    expect(carriers).toContain("does not mean live booking today");
    expect(carriers).toContain("adapter is switched on");
    expect(carriers).toContain("Scheduled");
    expect(carriers).toContain("Bosta");
    // the guard the old contract carried: never claim booking or tracking is live
    expect(carriers).not.toMatch(/live courier booking is available/i);
    expect(carriers).not.toMatch(/real-time GPS tracking is live/i);
  });

  it("keeps funders on referral boundaries without naming a funder before handoff", () => {
    expect(fundersRoute).toContain("FundersPage");
    expect(funders).toContain("The funder decides.");
    expect(funders).toContain("A referral opens only when the evidence is complete.");
    expect(funders).toContain("Independent institutions");
    expect(funders).toContain("not provisioned");
    expect(funders).not.toContain("Oliv");
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
    expect(funders).not.toMatch(/HotelsVendors (is|acts as) a lender/i);
  });

  // Superseded: the old test pinned the detailed founder bio, LinkedIn link and a "licensed funder partner" claim.
  // The user's recorded About decision (iMessages 2026-11-24 22:22 to 22:24) limits founder content to a short
  // milestone with the big-name firms only, and excludes the detailed bio, Al Manna and MozixWatt.
  // The licensed-partner claim has no grounding. This test guards those exclusions and the no-lending boundary.
  it("keeps About free of excluded founder detail and unsupported licensing claims", () => {
    const content = readFileSync("components/marketing/about-content.tsx", "utf8");
    const ui = readFileSync("lib/i18n/translations/ui.ts", "utf8");
    expect(about).toContain("AboutContent");
    for (const excluded of ["Al Manna", "MozixWatt", "licensed funder partner", "linkedin.com/in/", "Better Homes Qatar"]) {
      expect(about + content + ui).not.toContain(excluded);
    }
    expect(content).toContain("remain strictly with the funder");
    expect(about + content).not.toMatch(/HotelsVendors disburses/i);
  });
});
