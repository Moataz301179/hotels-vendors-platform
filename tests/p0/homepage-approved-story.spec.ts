import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");

describe("approved homepage product story", () => {
  it("hero is the owner reference: two plates that turn on a timer, a pause control that stops it, a poster preload", () => {
    const frames = hero.match(/src: "(\/[^"]+)"/g) ?? [];
    expect(frames.length).toBeGreaterThanOrEqual(2);
    for (const entry of frames) {
      const path = entry.replace('src: "', "").replace('"', "");
      expect(existsSync("public" + path)).toBe(true);
    }
    // rotation: a first swap, then a fixed interval, and a settle that ends the outgoing plate
    expect(hero).toContain("}, 7000);");
    expect(hero).toContain("}, 4200);");
    expect(hero).toContain("setOutgoingIndex(null), 1800");
    // pause: the effect stops while paused or reduced, and its cleanup clears every handle it owns
    expect(hero).toContain("if (reduced || paused || HERO_FRAMES.length < 2) return;");
    expect(hero).toContain("clearTimeout(first);");
    expect(hero).toContain("if (interval) clearInterval(interval);");
    expect(hero).toContain("if (settle) clearTimeout(settle);");
    expect(hero).toContain("aria-pressed={paused}");
    expect(hero).toContain("styles.pauseToggle");
    // the first plate is preloaded and the title carries the live frame index
    expect(hero).toContain('<link rel="preload" as="image" href={HERO_FRAMES[0].src} />');
    expect(hero).toContain("data-frame={frameIndex}");
    // the retired flip hero is gone
    expect(hero).not.toContain("styles.book");
    expect(hero).not.toContain("coverText");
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

