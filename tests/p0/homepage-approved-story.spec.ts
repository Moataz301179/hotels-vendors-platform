import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const heroCss = readFileSync("components/marketing/home-hero-portfolio.module.css", "utf8");
const advantages = readFileSync("components/marketing/home-advantages.tsx", "utf8");
const advantagesCss = readFileSync("components/marketing/home-advantages.module.css", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");
const panels = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
const panelsCss = readFileSync("components/marketing/home-advantage-panels.module.css", "utf8");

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

  it("uses one five-panel product story, placed after the solver, in one consistent existing palette", () => {
    expect(editorial.indexOf("<HomeSolverMotion")).toBeLessThan(editorial.indexOf("<HomeAdvantagePanels"));
    expect(editorial.indexOf("<HomeAdvantagePanels")).toBeLessThan(editorial.indexOf("<HomeDecisionView"));
    // Five panels, one block per locale.
    expect(panels.match(/number: "0/g)).toHaveLength(10);
    for (const number of ["01", "02", "03", "04", "05"]) {
      expect(panels).toContain(`number: "${number}"`);
    }
    // Strip comments first: the file says "no blue" in its header comment.
    expect(panelsCss.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/blue|indigo/i);
    expect(advantagesCss).not.toMatch(/blue|indigo/i);
  });

  it("drives the five states inside one sticky frame, keeping the static stack for reduced motion", () => {
    // one frame driven by scroll: a tall track holding a sticky frame
    expect(panelsCss).toMatch(/\.track\s*\{[^}]*height:\s*520svh/);
    expect(panelsCss).toMatch(/\.frame\s*\{[^}]*position:\s*sticky/);
    // the five states share one grid cell, so only the driven one is on screen
    expect(panelsCss).toMatch(/\.states > \.panel \{[^}]*grid-area: 1 \/ 1/);
    // the scroll position is exposed on the DOM so the states can be driven and tested
    expect(panels).toContain("data-progress={p.toFixed(3)}");
    expect(panels).toContain("data-state={panel.number}");
    // no position marker: no dots, no arrows, no rail of numbers
    expect(panelsCss).not.toMatch(/\.(dots|arrows|rail)\b/);
    // reduced motion keeps the untouched static mode: five articles, one per state
    expect(panelsCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(panels).toMatch(/if \(staticMode\) \{/);
    expect(panels).toMatch(/t\.panels\.map\(\(panel, index\) => \(\s*<article/);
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

