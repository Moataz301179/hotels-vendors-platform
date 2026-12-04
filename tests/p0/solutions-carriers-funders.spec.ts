import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const carriers = readFileSync("app/(marketing)/solutions/carriers/page.tsx", "utf8");
const funders = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const about = readFileSync("app/(marketing)/about/page.tsx", "utf8");

describe("carriers and funders solutions honesty", () => {
  it("states what the carrier portal builds today without claiming live courier booking", () => {
    expect(carriers).toContain("intended product scope");
    expect(carriers).toContain("HOVIN delivery codes");
    expect(carriers).toContain("EGYPT_PROVIDERS");
    expect(carriers).toContain("Adapter planned");
    expect(carriers).toContain("Not connected yet");
    expect(carriers).toContain("Live booking against Bosta, Aramex, Mylerz");
    expect(carriers).toContain("live GPS feed from an external carrier network");
    expect(carriers).toContain("not switched on");
  });

  it("keeps funders on referral boundaries without naming a funder before handoff", () => {
    expect(funders).toContain("HotelsVendors is not a lender");
    expect(funders).toContain("moneyMoved as false");
    expect(funders).toContain("independent funders");
    expect(funders).toContain("Live API keys, webhooks, and production routes are not provisioned");
    expect(funders).toContain("empty connected set");
    expect(funders).not.toContain("Oliv");
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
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
