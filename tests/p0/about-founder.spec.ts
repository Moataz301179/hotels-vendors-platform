import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The About page was rebuilt from scratch (2026-12-31 recreation order) and no
   longer renders the founder-bio template. The recorded About decision
   (iMessages 2026-11-24) survives as a set of EXCLUSIONS: the detailed founder
   bio, Al Manna, MozixWatt and Better Homes Qatar stay out of the page, and
   the no-credit-facility boundary holds. If the owner asks for the founder
   milestone back, it returns as keyed UI copy — not the old template. */

const about = readFileSync("components/marketing/about-page/about-page.tsx", "utf8");
const aboutCss = readFileSync("components/marketing/about-page/about-page.module.css", "utf8");
const route = readFileSync("app/(marketing)/about/page.tsx", "utf8");

describe("About founder milestone exclusions on the rebuilt page", () => {
  it("renders the rebuilt About component, not the old template", () => {
    expect(route).toContain("about-page");
  });

  it("keeps out skipped names, private deal detail, and unsupported claims", () => {
    const all = `${about}\n${aboutCss}\n${route}`;
    expect(all).not.toMatch(/Al Manna|Al Manaa|MozixWatt|MoziXwatt|Better Homes/i);
    expect(all).not.toMatch(/factoring|forex/i);
    expect(all).not.toMatch(/licensed funder|licensed partner|regulated by/i);
    expect(all).not.toMatch(/HotelsVendors (provides|offers) (credit|a credit facility|financing)/i);
    expect(all).not.toMatch(/linkedin\.com\/in\//i);
  });
});
