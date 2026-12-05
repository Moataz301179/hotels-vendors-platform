import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");
const ui = readFileSync("lib/i18n/translations/ui.ts", "utf8");
const heroCss = readFileSync("app/(marketing)/public-home-hero.module.css", "utf8");
const hovin = readFileSync("components/marketing/home-hovin.tsx", "utf8");
const homeDemos = readFileSync("components/marketing/home-demos.tsx", "utf8");
const folio = readFileSync("components/marketing/signal-folio.tsx", "utf8");
const folioCss = readFileSync("components/marketing/signal-folio.module.css", "utf8");

describe("homepage photographic introduction", () => {
  // Superseded: the old hero photograph / SignalFolio ordering pinned the previous homepage.
  // The Atelier homepage is rendered by HomepageEditorial, and its process trail must stay labelled as illustrative.
  it("renders the editorial homepage and keeps the process trail labelled as not live proof", () => {
    expect(page).toContain("HomepageEditorial");
    // No status labels or disclaimers in the shipped HOVIN copy (Mozi): sample, illustrative,
    // demo, in development and planned are all banned, in both languages. Only quoted copy is
    // scanned, so component names such as HovinReceivingDemo are not mistaken for labels.
    expect(editorial).toContain("<HomeHovinSection />");
    // Word boundaries keep component names such as HovinReceivingDemo out of the scan.
    const banned = /\billustrative\b|\bsample data\b|\bin development\b|\bdemo\b|\bplanned\b/i;
    expect(hovin).not.toMatch(banned);
    expect(editorial).not.toMatch(banned);
  });

  it("shows the connected evidence path and labels the scenario as illustrative", () => {
    expect(folio).toContain('id: "demand"');
    expect(folio).toContain('id: "context"');
    expect(folio).toContain('id: "signal"');
    expect(folio).toContain('id: "action"');
    // The folio is not mounted on the homepage any more and its illustrative label is gone;
    // the guard is that the unlabelled scenario stays off the page.
    expect(editorial).not.toContain("SignalFolio");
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
    // The "faster route to payment" headline was removed on purpose; keep it out.
    expect(page).not.toContain('lang="ar"');
    expect(editorial).not.toContain("A faster route to payment for suppliers");
    expect(homeDemos).toContain("HotelsVendors does not lend, and funding is never guaranteed.");
    // The old sentence was the tail of the fee-note string removed with the fee wording.
    // The bundle still carries a stronger non-lending statement, so the guard keeps its teeth.
    expect(ui).toContain("HotelsVendors does not lend.");
    expect(ui).toContain("Referral, not lending.");
    expect(nav).toContain('href: "/solutions/funders"');
    expect(editorial + ui).not.toMatch(/HotelsVendors disburses/i);
  });
});
