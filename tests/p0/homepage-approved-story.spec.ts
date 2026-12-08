import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const heroCss = readFileSync("components/marketing/home-hero-portfolio.module.css", "utf8");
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

  it("renders the owner spine in order: hero, ETA invoicing, solver, supplier strip, categories, HOVIN", () => {
    const order = [
      "<HomeHeroPortfolio",
      "<HomeIntegration",
      "<HomeSolverMotion",
      "<HomeSupplierStrip",
      "<HomeCategoryStrip",
      "<HomeHovinSection",
    ].map((tag) => editorial.indexOf(tag));
    for (const position of order) expect(position).toBeGreaterThan(-1);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // HomeAudience is kept by the owner; it sits between the strip and the categories.
    expect(editorial.indexOf("<HomeAudience")).toBeGreaterThan(editorial.indexOf("<HomeSupplierStrip"));
    expect(editorial.indexOf("<HomeAudience")).toBeLessThan(editorial.indexOf("<HomeCategoryStrip"));
  });

  it("keeps the supplier strip a real section with empty data until the owner supplies marks", () => {
    expect(editorial).toContain("<HomeSupplierStrip listedSuppliers={[]} />");
    expect(hero).toContain('data-section="supplier-strip"');
    expect(hero).toContain("listedSuppliers.length > 0");
  });

  it("has removed the workspace, advantage panels and product tour from the page and from disk", () => {
    for (const name of ["HomeWorkspace", "HomeAdvantagePanels", "HomeProductTour"]) {
      expect(editorial).not.toContain(name);
    }
    for (const file of ["home-workspace", "home-advantage-panels", "home-product-tour"]) {
      expect(existsSync("components/marketing/" + file + ".tsx")).toBe(false);
      expect(existsSync("components/marketing/" + file + ".module.css")).toBe(false);
    }
  });

  it("holds the palette lock in the homepage sections: no indigo or blue", () => {
    for (const file of ["home-solver-motion", "home-integration", "home-hovin"]) {
      const css = readFileSync("components/marketing/" + file + ".module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css).not.toMatch(/blue|indigo/i);
    }
  });

  it("classifies public navigation into the five approved groups", () => {
    for (const label of ["nav.platform", "nav.solutions", "nav.catalogue", "nav.hovin", "nav.company"]) {
      expect(nav).toContain(`label: "${label}"`);
    }
  });
});

