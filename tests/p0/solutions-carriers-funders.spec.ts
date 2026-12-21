import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The solutions pages are route wrappers over ported components; the honesty copy
// lives in the component that renders the page.
const carriers = readFileSync("components/marketing/pain-led/content.ts", "utf8");
const funders = readFileSync("components/marketing/pain-led/content.ts", "utf8");
const carriersRoute = readFileSync("app/(marketing)/solutions/carriers/page.tsx", "utf8");
const fundersRoute = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const about = readFileSync("app/(marketing)/about/page.tsx", "utf8");

describe("carriers and funders solutions honesty", () => {
  it("states what the carrier portal builds today without claiming live courier booking", () => {
    expect(carriersRoute).toContain("PainLedPage");
    expect(carriers).toContain("No live courier booking");
    expect(carriers).toContain("is not a live telematics feed");
    expect(carriers).toContain("adapter is provisioned and verified");
    expect(carriers).toContain("Scheduled, picked up");
    expect(carriers).toContain("No self-serve carrier signup");
    // the guard the old contract carried: never claim booking or tracking is live
    expect(carriers).not.toMatch(/live courier booking is available/i);
    expect(carriers).not.toMatch(/real-time GPS tracking is live/i);
  });

  it("keeps funders on referral boundaries without naming a funder before handoff", () => {
    expect(fundersRoute).toContain("PainLedPage");
    expect(funders).toContain("your decision");
    expect(funders).toContain("The referral opens only when evidence is complete");
    expect(funders).toContain("independent finance partner");
    expect(funders).toContain("No registered institutional connection");
    // Oliv referral-only status is disclosed honestly; it is not a live adapter claim.
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
    expect(funders).not.toMatch(/HotelsVendors (is|acts as) a lender/i);
  });

  // Superseded: the old test pinned the detailed founder bio, LinkedIn link and a "licensed funder partner" claim.
  // The user's recorded About decision (iMessages 2026-11-24 22:22 to 22:24) limits founder content to a short
  // milestone with the big-name firms only, and excludes the detailed bio, Al Manna and MozixWatt.
  // The licensed-partner claim has no grounding. This test guards those exclusions and the no-lending boundary.
  it("keeps About free of excluded founder detail and unsupported licensing claims", () => {
    const content = readFileSync("components/marketing/pain-led/content.ts", "utf8");
    const ui = readFileSync("lib/i18n/translations/ui.ts", "utf8");
    expect(about).toContain("PainLedPage");
    for (const excluded of ["Al Manna", "MozixWatt", "licensed funder partner", "linkedin.com/in/", "Better Homes Qatar"]) {
      expect(about + content + ui).not.toContain(excluded);
    }
    expect(content).toContain("credit decisions remain with the funder");
    expect(about + content).not.toMatch(/HotelsVendors disburses/i);
  });
});
