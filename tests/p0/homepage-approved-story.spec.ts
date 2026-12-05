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
const flow = readFileSync("components/marketing/home-record-flow.tsx", "utf8");
const flowCss = readFileSync("components/marketing/home-record-flow.module.css", "utf8");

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

  it("uses one five-state record flow, placed after the solver, in one consistent existing palette", () => {
    // the flow lives inside the hero stage, and the old standalone panel is gone
    expect(hero).toContain("<HomeRecordFlow");
    expect(hero).toContain("styles.recordLayer");
    expect(editorial).not.toContain("HomeAdvantagePanels");
    // and nothing renders a second copy of it anywhere on the page
    expect(editorial.match(/HomeRecordFlow/g) ?? []).toHaveLength(0);
    // Five states, one source for the markup and its copy.
    expect(flow).toContain("const STATES = [1, 2, 3, 4, 5] as const;");
    // Strip comments first: the files say "no blue" in their header comments.
    expect(flowCss.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/blue|indigo/i);
    expect(panelsCss.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/blue|indigo/i);
    expect(advantagesCss).not.toMatch(/blue|indigo/i);
  });

  it("drives the five states inside one sticky frame, keeping the static stack for reduced motion", () => {
    // the shell: a tall track holding a sticky frame, scroll position exposed
    expect(panelsCss).toMatch(/\.track\s*\{[^}]*height:\s*520svh/);
    expect(panelsCss).toMatch(/\.frame\s*\{[^}]*position:\s*sticky/);
    expect(panels).toContain("data-progress={p.toFixed(3)}");
    // the component owns the five states: one grid cell, paper ground on each
    expect(flowCss).toMatch(/\.stage\s*\{[^}]*grid-template-areas:\s*"frame"/);
    expect(flowCss).toMatch(/\.stage > \.panel\s*\{[^}]*grid-area:\s*frame/);
    expect(flowCss).toMatch(/\.panel\s*\{[^}]*background:\s*var\(--paper\)/);
    // fade-through: the outgoing state is out before the incoming one starts
    expect(flow).toContain("HANDOVER");
    expect(flow).toContain("opacityOf");
    // no position marker: no dots, no arrows, no rail of numbers
    expect(panelsCss).not.toMatch(/\.(dots|arrows|rail)\b/);
    expect(flowCss).not.toMatch(/\.(dots|arrows|rail)\b/);
    // reduced motion: the shell renders the component static and stops the track
    expect(panels).toContain("staticMode");
    expect(panelsCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(flowCss).toMatch(/\.root\[data-static="true"\] \.stage/);
  });

  it("places the unchanged supplier strip immediately after the story", () => {
    expect(editorial.indexOf("<HomeAdvantages />")).toBeLessThan(editorial.indexOf("<HomeSupplierStrip"));
    expect(editorial.indexOf("<HomeSupplierStrip")).toBeLessThan(editorial.indexOf("<HomeCategoryStrip"));
    // the strip keeps its names and carries no supplier photography
    expect(hero).toContain("Listed suppliers on the HotelsVendors registry.");
    expect(hero).not.toContain("Photos are the suppliers' own product shots");
    expect(hero).not.toMatch(/<Image[^>]*sup\.image/);
    expect(hero).not.toMatch(/<(?:Image|img)[^>]*["']\/(?:catalog|catalog-approved|catalog-approved-3k|assets\/suppliers)\//);
  });

  it("classifies public navigation into the five approved groups", () => {
    for (const label of ["nav.platform", "nav.solutions", "nav.catalogue", "nav.hovin", "nav.company"]) {
      expect(nav).toContain(`label: "${label}"`);
    }
  });
});

