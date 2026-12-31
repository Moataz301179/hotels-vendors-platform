import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");
const network = readFileSync("components/marketing/network-entry.tsx", "utf8");
const css = readFileSync("components/marketing/network-entry.module.css", "utf8");
const homeCss = readFileSync("app/(marketing)/public-home.module.css", "utf8");

// LEGACY: the NetworkEntry component is no longer mounted on the homepage. Tests below that read
// network-entry.tsx / .module.css cover the unmounted component only, not current homepage coverage.
// Current coverage: HomepageEditorial mounts HomeHeroPortfolio role entry and the registry CTA here;
// the purchase-step and platform-slide tablists belong to their own mounted components.
describe("homepage network entry (legacy unmounted component)", () => {
  it("renders the connected role switchboard instead of three marketing cards", () => {
    expect(page).toContain("HomepageEditorial");
    // Owner-approved restructure (2026-12-14 session): cinematic hero mounts
    // in place of the portfolio hero; the join network is merged into the
    // registry finale with the category orbit instead of rendering standalone.
    expect(editorial).toContain("<HomeCinematicHero");
    expect(editorial).toContain("<EditorialReveal as=\"section\" className={styles.registryFinale}");
    expect(editorial).toContain("<HomeCategoryOrbit");
    // The standalone registry CTA was removed with the category rail: both
    // duplicated the merged registry finale, and the join network entry
    // lives in the hero only (asserted below), never twice on the page.
    expect(editorial).not.toContain('data-section="join-network"');
    expect(hero).toContain("data-hero-portfolio");
    expect(hero).toContain('aria-labelledby="home-hero-title"');
    expect(hero).toContain("/hero-entrance.jpg");
    expect(hero).not.toContain("coverText");
    // Fees section removed from the homepage (standing revenue-model rule).
    expect(editorial).not.toContain("planningSection");
    expect(editorial).not.toContain("fee-funding-title");
    // Supplier network heading is the owner's line with no count prefix,
    // rendered by HomeJoinNetwork in the hero portfolio file.
    expect(hero).toContain('data-section="join-network"');
    expect(hero).toContain('"One requirement. Every supplier priced against the same specification."');
    expect(hero).toContain('<Link href="/register?type=hotel">');
    expect(hero).toContain('<Link href="/register?type=supplier">');
    expect(hero).not.toContain("joinPath");
  });

  it("keeps self-serve destinations and controlled partner language", () => {
    expect(network).toContain('href: "/hotels/join"');
    expect(network).toContain('href: "/suppliers/signup"');
    expect(network).toContain('href: "/hovin"');
    expect(network).toContain("Carriers and funders enter through controlled partner onboarding.");
    // Sign-in and account creation stay reachable from the public header on every page.
    expect(nav).toContain('href="/login"');
    expect(nav).toContain('href="/register"');
    expect(nav).toContain('href="/auth/continue"');
  });

  it("uses a connected map, a selected-role console, and real keyboard interaction", () => {
    expect(network).toContain('role="tablist"');
    expect(network).toContain('role="tab"');
    expect(network).toContain("ArrowLeft");
    expect(network).toContain("ArrowRight");
    // Rewritten component: a tab strip, one selected-role console, facts list and action link.
    expect(css).toContain(".tabs");
    expect(css).toContain(".tab");
    expect(css).toContain(".console");
    expect(css).toContain(".facts");
    expect(css).toContain(".action");
    expect(network).toContain("styles.action");
  });

  it("keeps the sourcing atlas as editorial rows rather than boxed cards", () => {
    expect(homeCss).toMatch(/\.categoryGrid\s*\{[^}]*grid-template-columns: repeat\(2/s);
    const cardRule = homeCss.match(/\.categoryCard\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(cardRule).toContain("grid-template-columns");
    expect(cardRule).toContain("border-top: 1px solid var(--line)");
    expect(cardRule).not.toContain("border: 1px solid var(--line)");
    expect(cardRule).not.toContain("background: var(--paper-0)");
  });

  it("uses the current palette tokens and none of the old cobalt, ice or OLED tokens", () => {
    // Palette pass converted the legacy component to palette tokens; the old
    // cobalt/ice/OLED chrome tokens and gradients may not come back.
    expect(css).not.toMatch(/var\(--(chrome-oled|cobalt-\d+|ice-\d+)\)/);
    expect(css).toMatch(/var\(--pal-/i);
    expect(css).not.toMatch(/linear-gradient/i);
  });
});

