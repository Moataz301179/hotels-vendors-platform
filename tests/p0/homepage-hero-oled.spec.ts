import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const heroCss = readFileSync("app/(marketing)/public-home-hero.module.css", "utf8");
const folio = readFileSync("components/marketing/signal-folio.tsx", "utf8");
const folioCss = readFileSync("components/marketing/signal-folio.module.css", "utf8");

describe("homepage photographic introduction", () => {
  it("restores the hotel photograph and keeps the network demo outside the introduction", () => {
    expect(page).toContain('src="/hero-clean.jpeg"');
    expect(page).toContain('heroStyles.networkPreview');
    expect(page.indexOf('<SignalFolio />')).toBeGreaterThan(page.indexOf('</section>'));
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

  it("uses only approved theme tokens and the requested hero hierarchy", () => {
    expect(heroCss).toContain("var(--chrome-oled)");
    expect(heroCss).toContain("var(--cobalt-600)");
    expect(heroCss).toContain("var(--amber-soft)");
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*font-size:\s*clamp\(34px, 3.5vw, 50px\)/s);
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*line-height:\s*1\.13/s);
    expect(heroCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(folioCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
  });

  it("offers the English 48-hour funder pathway without claiming HV lends", () => {
    expect(page).not.toContain('lang="ar"');
    expect(page).toContain("A faster route to payment for suppliers");
    expect(page).toContain("HotelsVendors does not lend");
    expect(page).toContain("/solutions/funders");
    expect(page).not.toMatch(/HotelsVendors disburses/i);
  });
});
