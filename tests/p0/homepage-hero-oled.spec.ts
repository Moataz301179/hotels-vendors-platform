import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const heroCss = readFileSync("app/(marketing)/public-home-hero.module.css", "utf8");
const folio = readFileSync("components/marketing/signal-folio.tsx", "utf8");
const folioCss = readFileSync("components/marketing/signal-folio.module.css", "utf8");

describe("homepage Signal Folio stage", () => {
  it("uses a full-width product stage instead of a copy/photo split", () => {
    expect(page).toContain("heroStyles.topBand");
    expect(page).toContain("<SignalFolio />");
    expect(heroCss).toMatch(/\.hero\s*\{[^}]*background:\s*var\(--chrome-oled\)/s);
    expect(heroCss).toMatch(/\.topBand\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1\.18fr\) minmax\(390px, \.82fr\)/s);
    expect(page).not.toContain("heroStyles.imageFrame");
    expect(page).not.toContain("heroStyles.recordPlate");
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
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*font-size:\s*clamp\(54px, 7vw, 104px\)/s);
    expect(heroCss).toMatch(/\.copy h1\s*\{[^}]*line-height:\s*\.92/s);
    expect(heroCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(folioCss).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
  });

  it("offers the Arabic 48-hour funder pathway without claiming HV lends", () => {
    expect(page).toContain('lang="ar"');
    expect(page).toContain('dir="rtl"');
    expect(page).toContain("خيار للمورّد: الحصول على مستحقاته خلال ٤٨ ساعة عبر جهات تمويل مستقلة ضمن الشبكة");
    expect(page).toContain("HotelsVendors does not lend");
    expect(page).toContain("/solutions/funders");
    expect(page).not.toMatch(/HotelsVendors disburses/i);
  });
});
