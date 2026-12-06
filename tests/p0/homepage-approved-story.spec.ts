import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const heroCss = readFileSync("components/marketing/home-hero-portfolio.module.css", "utf8");
const advantages = readFileSync("components/marketing/home-advantages.tsx", "utf8");
const advantagesCss = readFileSync("components/marketing/home-advantages.module.css", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");

describe("approved homepage product story", () => {
  it("keeps the two information panels and centered title above an unobstructed image", () => {
    // Approved flip hero (Mozi 2026-11-30): title block first, then the scroll-linked flip stage, role panels below.
    expect(hero.indexOf("styles.head")).toBeLessThan(hero.indexOf("styles.book"));
    expect(hero.indexOf("styles.book")).toBeLessThan(hero.indexOf("styles.infoGrid"));
    expect(heroCss).toContain("rotateX");
    expect(hero.match(/className={styles.infoPanel}/g)).toHaveLength(2);
    expect(hero).not.toContain("coverText");
    expect(heroCss).not.toContain(".coverText");
    expect(heroCss).toContain("text-align: center");
  });

  it("uses one eight-chapter product story and one consistent existing palette", () => {
    for (const id of ["autopilot", "multi-property", "solver", "pre-spend", "inventory", "hovin", "accounting", "cash-flow"]) {
      expect(advantages).toContain(`id: "${id}"`);
    }
    expect(advantages.match(/id: "/g)).toHaveLength(8);
    expect(advantages).toContain('data-slide="1"');
    expect(advantages).not.toContain("data-pal=");
    expect(advantagesCss).not.toMatch(/blue|indigo/i);
    // The per-chapter "Illustrative scenario." label was removed on 2026-12-06 with the other status,
    // sample and demo labels. The chapters are still illustrative and the intro still says so, so the
    // guard now runs the other way: no status chip may come back, and the intro must not promise one.
    expect(advantages).not.toContain("Illustrative scenario.");
    expect(advantages).not.toMatch(/\{(?:slide|chapter|s)\.status\}/);
    expect(advantages).toContain("Every example is illustrative.");
    expect(advantages).not.toContain("marked with its status");
  });

  it("places the unchanged supplier strip immediately after the story", () => {
    expect(editorial.indexOf("<HomeAdvantages />")).toBeLessThan(editorial.indexOf("<HomeSupplierStrip"));
    expect(editorial.indexOf("<HomeSupplierStrip")).toBeLessThan(editorial.indexOf("<HomeCategoryStrip"));
    expect(hero).toContain("Listed suppliers on the HotelsVendors registry. Photos are the suppliers' own product shots.");
  });

  it("classifies public navigation into the five approved groups", () => {
    for (const label of ["nav.platform", "nav.solutions", "nav.catalogue", "nav.hovin", "nav.company"]) {
      expect(nav).toContain(`label: "${label}"`);
    }
  });
});

