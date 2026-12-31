import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The solutions pages are purpose-built components (2026-12-31 recreation);
// they no longer render the shared PainLedPage template. The honesty
// contracts moved with them: each truth below is asserted against the page's
// own component source, so a recreation cannot silently drop a boundary.
const carriers = readFileSync("components/marketing/solutions-carriers-page/solutions-carriers-page.tsx", "utf8");
const funders = readFileSync("components/marketing/solutions-funders-page/solutions-funders-page.tsx", "utf8");
const index = readFileSync("components/marketing/solutions-index-page/solutions-index-page.tsx", "utf8");
const about = readFileSync("components/marketing/about-page/about-page.tsx", "utf8");
const carriersRoute = readFileSync("app/(marketing)/solutions/carriers/page.tsx", "utf8");
const fundersRoute = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const indexRoute = readFileSync("app/(marketing)/solutions/page.tsx", "utf8");
const aboutRoute = readFileSync("app/(marketing)/about/page.tsx", "utf8");

describe("carriers and funders solutions honesty", () => {
  it("routes render their own rebuilt components, not the shared template", () => {
    expect(carriersRoute).toContain("solutions-carriers-page");
    expect(fundersRoute).toContain("solutions-funders-page");
    expect(indexRoute).toContain("solutions-index-page");
    expect(aboutRoute).toContain("about-page");
  });

  it("states what the carrier portal builds today without claiming live courier booking", () => {
    expect(carriers).toContain("Scheduled deliveries and pickup, on the record.");
    // lifecycle vocabulary stays: scheduled / picked up, recorded by the carrier team
    expect(carriers).toContain("Scheduled");
    expect(carriers).toContain("Picked up");
    expect(carriers).toMatch(/carrier signup is not self-serve/i);
    // the guard the old contract carried: never claim booking or tracking is live
    expect(carriers).toContain("Live courier booking is not switched on.");
    expect(carriers).toContain("no telematics or GPS stream");
    expect(carriers).toMatch(/only after it is provisioned and verified/i);
    expect(carriers).not.toMatch(/live courier booking is available/i);
    expect(carriers).not.toMatch(/real-time GPS tracking is live/i);
  });

  it("keeps funders on referral boundaries without naming a funder before handoff", () => {
    expect(funders).toMatch(/referral opens only when/i);
    expect(funders).toContain("Credit decisions remain with the funder.");
    expect(funders).toContain("Not a lender.");
    expect(funders).toMatch(/does not price credit, hold hotel funds or disburse payouts/i);
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
    expect(funders).not.toMatch(/HotelsVendors (is|acts as) a lender/i);
  });

  it("splits the four doors: hotels and suppliers self-serve, carriers and funders through controlled onboarding", () => {
    expect(index).toMatch(/self-serve/i);
    expect(index).toMatch(/controlled onboarding/i);
    for (const href of ["/solutions/hotels", "/solutions/suppliers", "/solutions/carriers", "/solutions/funders"]) {
      expect(index + indexRoute).toContain(href);
    }
  });

  // Superseded: the old test pinned the detailed founder bio, LinkedIn link and a "licensed funder partner" claim.
  // The user's recorded About decision (iMessages 2026-11-24 22:22 to 22:24) limits founder content to a short
  // milestone with the big-name firms only, and excludes the detailed bio, Al Manna and MozixWatt.
  // The licensed-partner claim has no grounding. This test guards those exclusions and the no-lending boundary
  // against every file the recreated routes render.
  it("keeps About free of excluded founder detail and unsupported licensing claims", () => {
    for (const excluded of ["Al Manna", "MozixWatt", "licensed funder partner", "linkedin.com/in/", "Better Homes Qatar"]) {
      expect(about + carriers + funders + index).not.toContain(excluded);
      expect(aboutRoute + carriersRoute + fundersRoute).not.toContain(excluded);
    }
    expect(funders).toContain("Credit decisions remain with the funder.");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
  });
});
