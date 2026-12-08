import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");

describe("approved homepage product story", () => {
  it("hero is one plate (hero-entrance.jpg): rotation machinery retained, a pause control that stops it, a poster preload", () => {
    const frames = hero.match(/src: "(\/[^"]+)"/g) ?? [];
    // One plate by the owner's design pass (2026-12-08): the rotation code stays
    // for a second frame, but a single frame is the shipped plate.
    expect(frames.length).toBeGreaterThanOrEqual(1);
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

  it("renders the spine in order: hero, solver, ETA invoicing, workspace, five cards, supplier strip, categories, purchase-record carousels, HOVIN, join network, help line", () => {
    const order = [
      "<HomeHeroPortfolio",
      "<HomeSolverMotion",
      "<HomeIntegration",
      "<HomeWorkspace",
      "<HomeAdvantagePanels",
      "<HomeSupplierStrip",
      "<HomeCategoryStrip",
      "<HomeScrollStory",
      "<HomeHovinSection",
      "<HomeJoinNetwork",
      "<HomeHelpLine",
    ].map((tag) => editorial.indexOf(tag));
    for (const position of order) expect(position).toBeGreaterThan(-1);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // HomeAudience is kept by the owner; HomeSupplierStrip renders it after the
    // strip (in home-hero-portfolio.tsx), before the categories band.
    expect(hero).toContain("<HomeAudience />");
    expect(hero).toContain("export function HomeAudience");
  });

  it("keeps the supplier strip a real section with empty data until the owner supplies marks", () => {
    expect(editorial).toContain("<HomeSupplierStrip listedSuppliers={supplierMarks.map");
    expect(hero).toContain('data-section="supplier-strip"');
    expect(hero).toContain("data-empty");
  });

  it("restores the workspace and the five advantage panels (deleted by f877ac40), numbered 01 to 05; the product tour stays removed", () => {
    // Deliberate reversal of the earlier removal assertion (2026-12-08 brief):
    // the five historical cards and the workspace block are back on the page.
    for (const name of ["HomeWorkspace", "HomeAdvantagePanels"]) {
      expect(editorial).toContain("<" + name);
    }
    expect(editorial).not.toContain("HomeProductTour");
    for (const file of ["home-workspace", "home-advantage-panels"]) {
      expect(existsSync("components/marketing/" + file + ".tsx")).toBe(true);
      expect(existsSync("components/marketing/" + file + ".module.css")).toBe(true);
    }
    expect(existsSync("components/marketing/home-product-tour.tsx")).toBe(false);
    expect(existsSync("components/marketing/home-product-tour.module.css")).toBe(false);
    const panels = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
    for (const number of ['"01"', '"02"', '"03"', '"04"', '"05"']) {
      expect(panels).toContain(`number: ${number}`);
    }
    expect(panels).toContain('data-section="five-cards"');
  });

  it("holds the palette lock in the homepage sections: no indigo or blue", () => {
    for (const file of ["home-solver-motion", "home-integration", "home-hovin"]) {
      const css = readFileSync("components/marketing/" + file + ".module.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css).not.toMatch(/blue|indigo/i);
    }
  });

  it("assigns one photograph plate per named section, none to categories, and no chess plate anywhere", () => {
    const solver = readFileSync("components/marketing/home-solver-motion.tsx", "utf8");
    const hovin = readFileSync("components/marketing/home-hovin.tsx", "utf8");
    const scroll = readFileSync("components/marketing/home-scroll-story.tsx", "utf8");
    const panels = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
    expect(hero).toContain("/hero-entrance.jpg");
    expect(solver).toContain("/solver-decision.jpg");
    expect(existsSync("public/solver-decision.jpg")).toBe(true);
    expect(panels).toContain("/buffet-line.jpg");
    expect(hovin).toContain("/hovin-receiving-field.jpg");
    expect(hovin).not.toContain("/poolside.jpg");
    // Categories carry hospitality photography (scene imagery), never catalogue
    // product shots: images come from the page's operating-area definitions.
    expect(scroll).toContain("a.image");
    expect(scroll).toContain("catImg");
    const page = readFileSync("app/(marketing)/page.tsx", "utf8");
    expect(page).not.toContain("/catalog/safety.jpg");
    expect(page).not.toContain("/catalog/uniforms.jpg");
    expect(page).not.toContain("/category-guest-supplies.webp");
    expect(page).toContain("/src-albatros-entrance.webp");
    expect(page).toContain("/src-joudyan-restaurant.webp");
    expect(page).toContain("/hero-clean.jpeg");
    for (const src of [hero, solver, hovin, scroll, panels, editorial]) {
      expect(src).not.toContain("hero-chess-plate");
      expect(src).not.toContain("knight-icon");
    }
  });

  it("classifies public navigation into the five approved groups", () => {
    for (const label of ["nav.platform", "nav.solutions", "nav.catalogue", "nav.hovin", "nav.company"]) {
      expect(nav).toContain(`label: "${label}"`);
    }
  });
});

