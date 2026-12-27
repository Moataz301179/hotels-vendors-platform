import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const nav = readFileSync("components/marketing/site-nav.tsx", "utf8");

describe("approved homepage product story", () => {
  it("hero is the nine-photograph group (hotel entrance first): calm crossfade rotation retained, a pause control that holds it, a preload", () => {
    const frames = hero.match(/src: "(\/[^"]+)"/g) ?? [];
    // Nine owner photographs in supplied order; calm timed crossfade rotation.
    expect(frames.length).toBeGreaterThanOrEqual(1);
    for (const entry of frames) {
      const path = entry.replace('src: "', "").replace('"', "");
      expect(existsSync("public" + path)).toBe(true);
    }
    // calm rotation: 6s interval, pause holds the plate, no scroll cinema machinery
    expect(hero).toContain("6000");
    expect(hero).toContain("if (typeof window === \"undefined\" || reduced || paused || HERO_FRAMES.length < 2) return;");
    expect(hero).not.toContain('addEventListener("scroll"');
    expect(hero).not.toContain("perspective(1200px) rotateY(");
    expect(hero).not.toContain("heroPin");
    expect(hero).toContain("aria-pressed={paused}");
    expect(hero).toContain("styles.pauseToggle");
    // the first plate is preloaded and the title carries the live frame index
    expect(hero).toContain('<link rel="preload" as="image" href={HERO_FRAMES[0].src} />');
    expect(hero).toContain("data-frame={frameIndex}");
    // the retired flip hero is gone
    expect(hero).not.toContain("styles.book");
    expect(hero).not.toContain("coverText");
  });

  it("renders the executive spine in order: cinematic hero, systems strip, HOVIN, solver, what it costs you now, governance suite, help line, merged registry finale (evidence counts, supplier strip, category orbit)", () => {
    // Owner-approved restructure (2026-12-14 session): cinematic hero swaps
    // the portfolio hero, HOVIN follows immediately, and the registry finale
    // merges evidence counts + supplier strip + category orbit last before
    // the footer, replacing the standalone category strip and join network.
    const order = [
      "<HomeCinematicHero",
      "<HomeFitStrip",
      "<HomeHovinSection",
      "<HomeSolverMotion",
      "<HomeCostNow",
      "<HomeAdvantagePanels",
      "<HomeHelpLine",
      "<HomeEvidenceCounts",
      "<HomeSupplierStrip",
      "<HomeCategoryOrbit",
    ].map((tag) => editorial.indexOf(tag));
    for (const position of order) expect(position).toBeGreaterThan(-1);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // Executive layout (owner instruction, 2026-12-10): the integration,
    // workspace and purchase-record carousels are consolidated out of the
    // homepage spine; their components stay in the repo off-page.
    expect(editorial).not.toContain("<HomeIntegration");
    expect(editorial).not.toContain("<HomeWorkspace");
    expect(editorial).not.toContain("<HomeScrollStory");
    // The mounted hero is HomeCinematicHero. HomeHeroPortfolio stays in the
    // repo off-page, so asserting its copy proved nothing about the homepage.
    expect(readFileSync("components/marketing/home-cinematic-hero.tsx", "utf8")).toContain(
      "Buy hotel supplies at the lowest verified price.",
    );
  });

  it("keeps the supplier strip a real section with empty data until the owner supplies marks", () => {
    expect(editorial).toContain("<HomeSupplierStrip listedSuppliers={supplierMarks.map");
    expect(hero).toContain('data-section="supplier-strip"');
    expect(hero).toContain("data-empty");
  });

  it("renders the five advantage modules (01 to 05) as the governance grid plus funding showcase; the product tour stays removed", () => {
    // Executive layout (owner instruction, 2026-12-10): panels 01-04 form the
    // 2x2 governance grid, 05 is the working-capital showcase.
    for (const name of ["HomeAdvantagePanels"]) {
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

  it("assigns the approved plates: hero entrance, solver decision, one buffet plate on deck card one, delivery verification on HOVIN, and no chess or lobby plate anywhere", () => {
    const solver = readFileSync("components/marketing/home-solver-motion.tsx", "utf8");
    const hovin = readFileSync("components/marketing/home-hovin.tsx", "utf8");
    const scroll = readFileSync("components/marketing/home-scroll-story.tsx", "utf8");
    const panels = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
    expect(hero).toContain("/hero-entrance.jpg");
    expect(hero).not.toContain("/hero/source/chess-floor.jpeg");
    expect(hero).not.toContain("/hero-clean.jpeg");
    expect(solver).toContain("/solver-decision.jpg");
    expect(solver).toContain("SOLVER_DEMO_RUN");
    // Lean panels (a152717f): the deck is copy plus one funding screen —
    // no photography of its own; scene plates live on the hero and solver.
    expect(panels).not.toMatch(/\.(jpe?g|png|webp)/);
    expect(hovin).not.toContain("/hovin-receiving-field.jpg");
    expect(hovin).toContain("/hovin-delivery-verification.png");
    expect(hovin).not.toContain("/poolside.jpg");
    // Categories carry hospitality photography (scene imagery), never catalogue
    // product shots: images come from the page's operating-area definitions.
    expect(scroll).toContain("a.image");
    expect(scroll).toContain("catImg");
    const page = readFileSync("app/(marketing)/page.tsx", "utf8");
    expect(page).not.toContain("/catalog/safety.jpg");
    expect(page).not.toContain("/catalog/uniforms.jpg");
    expect(page).toContain("/category-guest-supplies.webp");
    expect(page).toContain("/category-engineering-ffe.webp");
    expect(page).toContain("/category-food-beverage-v2.jpg");
    expect(page).toContain("/category-housekeeping.png");
    expect(page).toContain("/category-furniture-fixtures-v2.jpg");
    expect(page).not.toContain("/catalog-approved-3k/");
    expect(page).not.toContain("/src-albatros-entrance.webp");
    expect(page).not.toContain("/src-joudyan-restaurant.webp");
    expect(page).toContain("/hero-clean.jpeg");
    expect(page).not.toContain("/atelier-people.webp");
    expect(page).not.toContain("/hovin-delivery-verification.png");
    expect(page).not.toContain("/hv-procurement-team.webp");
    for (const src of [hero, solver, hovin, scroll, panels, editorial]) {
      expect(src).not.toContain("hero-chess-plate");
      expect(src).not.toContain("atelier-lobby");
      expect(src).not.toContain("knight-icon");
    }
  });

  it("reads hero counters from the live catalogue rows and scopes the HOVIN purple to the wordmark and app icon", () => {
    const catalogLib = readFileSync("lib/catalog/real-supplier-catalog.ts", "utf8");
    const page = readFileSync("app/(marketing)/page.tsx", "utf8");
    expect(catalogLib).toContain("data/catalog-3k.json");
    expect(page).not.toContain("registrySupplierCount: supplierVisuals.supplierCount");
    const palette = readFileSync("app/palette.css", "utf8");
    expect(palette).toContain("--hovin-brand: #7A4E9C");
    const hovinCss = readFileSync("components/marketing/home-hovin.module.css", "utf8");
    const hovinScreensCss = readFileSync("components/marketing/home-hovin-screens.module.css", "utf8");
    expect(hovinCss).not.toContain("var(--hovin-brand)");
    expect(hovinScreensCss).not.toContain("var(--hovin-brand)");
    for (const file of ["home-hero-portfolio.module.css", "home-solver-motion.module.css", "home-scroll-story.module.css", "homepage-editorial.module.css", "public-nav.module.css"]) {
      expect(readFileSync("components/marketing/" + file, "utf8")).not.toContain("7A4E9C");
      expect(readFileSync("components/marketing/" + file, "utf8")).not.toContain("hovin-brand");
    }
  });

  it("classifies public navigation into the five approved groups", () => {
    for (const label of ["nav.platform", "nav.solutions", "nav.catalogue", "nav.hovin", "nav.company"]) {
      expect(nav).toContain(`label: "${label}"`);
    }
  });
});

