import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");
const network = readFileSync("components/marketing/network-entry.tsx", "utf8");
const css = readFileSync("components/marketing/network-entry.module.css", "utf8");
const homeCss = readFileSync("app/(marketing)/public-home.module.css", "utf8");

// LEGACY: the NetworkEntry component is no longer mounted on the homepage. Tests below that read
// network-entry.tsx / .module.css cover the unmounted component only, not current homepage coverage.
// Current coverage: HomepageEditorial role tabs here, plus public-route-continuity.spec.ts.
describe("homepage network entry (legacy unmounted component)", () => {
  it("renders the connected role switchboard instead of three marketing cards", () => {
    // Superseded: the homepage no longer mounts NetworkEntry; the role selector is in HomepageEditorial.
    expect(page).toContain("HomepageEditorial");
    expect(editorial).toContain('role="tablist"');
    expect(editorial).toContain('role="tab"');
    expect(editorial).toContain("ArrowRight");
    expect(network).toContain("Your role becomes a live connection into the commercial trail.");
    expect(network).toContain('aria-label="Choose your network role"');
    expect(network).toContain("aria-controls");
    expect(network).toContain('id: "hotel"');
    expect(network).toContain('id: "supplier"');
    expect(network).toContain('id: "receiving"');
    expect(network).not.toContain("joinPath");
  });

  it("keeps self-serve destinations and controlled partner language", () => {
    expect(network).toContain('href: "/hotels/signup"');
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

  it("uses the Atelier mauve palette and none of the old cobalt, ice or OLED tokens", () => {
    // Atelier mauve ground: none of the old cobalt/ice/OLED chrome tokens may come back.
    expect(css).not.toMatch(/var\(--(chrome-oled|cobalt-\d+|ice-\d+)\)/);
    expect(css).toMatch(/#F7F4F6|var\(--hv-/i);
    expect(css).not.toMatch(/#d9b85a|#16191c|#22282c|#252b2f|#1c2023/i);
    expect(css).not.toMatch(/linear-gradient/i);
  });
});
