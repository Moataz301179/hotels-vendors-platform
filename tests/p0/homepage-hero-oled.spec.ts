import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const editorialCss = readFileSync("components/marketing/homepage-editorial.module.css", "utf8");
const heroCss = readFileSync("app/(marketing)/public-home-hero.module.css", "utf8");
const funders = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const about = readFileSync("components/marketing/about-content.tsx", "utf8");

describe("homepage photographic introduction", () => {
  it("renders the selected photographic introduction and keeps later sections outside it", () => {
    expect(page).toContain("<HomepageEditorial");
    expect(editorial).toContain('src="/atelier-lobby.jpg"');
    expect(editorial).toContain('src="/atelier-people.webp"');
    expect(editorial).toContain("function RoleEntryStrip");
    const heroTitleIndex = editorial.indexOf('id="home-hero-title"');
    for (const section of [
      "<SupplierNetwork",
      "<OperatingAreas",
      "<FeaturedProducts",
      "<RoleEntryStrip",
    ]) {
      expect(editorial.indexOf(section)).toBeGreaterThan(heroTitleIndex);
    }
    expect(page).not.toContain('"/hero-clean.jpeg"');
  });

  it("keeps the mounted narrative to labelled intended-process controls", () => {
    expect(page).toContain("<HomepageEditorial");
    expect(editorial).toContain('role="tablist"');
    expect(editorial).toContain("aria-live=\"polite\"");
    expect(editorial).toContain("not proof that every flow is live");
    expect(editorial).not.toContain("<SignalFolio");
    expect(editorial).not.toContain("<ProcurementTrail");
  });

  it("uses only the institutional hv tokens and the requested hero hierarchy", () => {
    expect(editorialCss).toContain("var(--hv-bg-canvas)");
    expect(editorialCss).toContain("var(--hv-border-subtle)");
    expect(editorialCss).toContain("var(--hv-text-primary)");
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*font-size:\s*clamp\(34px, 3.5vw, 50px\)/s);
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*line-height:\s*1\.13/s);
    expect(heroCss).not.toContain("var(--chrome-oled)");
    expect(heroCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
  });

  it("offers the referral-only funder pathway without claiming HV lends or disburses", () => {
    expect(page).not.toContain('lang="ar"');
    expect(about).toContain("give independent funders cleaner evidence while credit decisions, pricing, and disbursements remain strictly with the funder");
    expect(funders).toContain("HotelsVendors is not a lender");
    expect(funders).toContain("empty connected set");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toContain("Oliv");
  });
});
