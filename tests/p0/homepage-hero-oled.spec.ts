import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const editorialCss = readFileSync("components/marketing/homepage-editorial.module.css", "utf8");
const heroCss = readFileSync("app/(marketing)/public-home-hero.module.css", "utf8");
const folio = readFileSync("components/marketing/signal-folio.tsx", "utf8");
const folioCss = readFileSync("components/marketing/signal-folio.module.css", "utf8");
const funders = readFileSync("app/(marketing)/solutions/funders/page.tsx", "utf8");
const about = readFileSync("components/marketing/about-content.tsx", "utf8");

describe("homepage photographic introduction", () => {
  it("renders the photographic editorial hero and keeps the network trail outside the introduction", () => {
    expect(page).toContain("<HomepageEditorial");
    expect(editorial).toContain('src="/catalog/category-furniture.jpg"');
    expect(editorial).toContain("function RoleEntryStrip");
    expect(editorial.indexOf("<ProcurementTrail />")).toBeGreaterThan(editorial.indexOf('id="home-hero-title"'));
    expect(page).not.toContain('"/hero-clean.jpeg"');
  });

  it("shows the connected evidence path and labels the scenario as illustrative", () => {
    expect(folio).toContain('id: "demand"');
    expect(folio).toContain('id: "context"');
    expect(folio).toContain('id: "signal"');
    expect(folio).toContain('id: "action"');
    expect(folio).toContain("Illustrative network scenario");
    expect(folio).toContain("Evidence ledger");
    expect(folio).toContain("Human action");
    expect(folio).toContain("No automatic award");
    expect(folio).toContain("Awaiting verified supplier feeds");
  });

  it("animates one controlled signal trace with keyboard-accessible stages", () => {
    expect(folio).toContain('role="tab"');
    expect(folio).toContain('aria-selected={selected}');
    expect(folio).toContain("ArrowRight");
    expect(folioCss).toContain("@keyframes signal-flow");
    expect(folioCss).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("uses only the institutional hv tokens and the requested hero hierarchy", () => {
    expect(editorialCss).toContain("var(--hv-bg-canvas)");
    expect(editorialCss).toContain("var(--hv-border-subtle)");
    expect(editorialCss).toContain("var(--hv-text-primary)");
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*font-size:\s*clamp\(34px, 3.5vw, 50px\)/s);
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*line-height:\s*1\.13/s);
    expect(heroCss).not.toContain("var(--chrome-oled)");
    expect(heroCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(folioCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
  });

  it("offers the referral-only funder pathway without claiming HV lends or disburses", () => {
    expect(page).not.toContain('lang="ar"');
    expect(about).toContain("does not lend");
    expect(about).toContain("/solutions/funders");
    expect(funders).toContain("HotelsVendors is not a lender");
    expect(funders).toContain("empty connected set");
    expect(funders).not.toMatch(/HotelsVendors disburses/i);
    expect(funders).not.toContain("CHV000");
    expect(funders).not.toContain("Oliv");
  });
});
