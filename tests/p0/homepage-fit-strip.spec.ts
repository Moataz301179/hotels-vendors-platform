import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The systems-fit band must stay a statement of what the product actually
   does. It names the ledgers customers already run, but it may never read as
   an integration or certification claim, and it may never promise a
   connection nobody has built. */
const hero = readFileSync("components/marketing/home-hero-portfolio.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");

describe("systems-fit band stays a fit statement", () => {
  it("is mounted directly under the hero", () => {
    expect(editorial).toContain("<HomeFitStrip />");
    expect(editorial.indexOf("<HomeFitStrip />")).toBeGreaterThan(editorial.indexOf("<HomeHeroPortfolio"));
    expect(editorial.indexOf("<HomeFitStrip />")).toBeLessThan(editorial.indexOf("<HomeEvidenceCounts"));
  });

  it("claims only export and e-invoicing, never integration or certification", () => {
    const start = hero.indexOf("export function HomeFitStrip()");
    const raw = start >= 0 ? hero.slice(start, hero.indexOf("export function HomeSupplierStrip")) : "";
    // Comments explain the boundary and may name it; only rendered strings count.
    const block = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    expect(block.length).toBeGreaterThan(200);
    for (const word of ["integrated", "integration", "certified", "connector", "sync", "two-way", "real-time"]) {
      expect(block.toLowerCase()).not.toContain(word);
    }
    expect(block).toContain("CSV/XLSX");
    expect(block).toContain("ETA");
  });

  it("names no ERP the product cannot hand a file to", () => {
    const names = hero.match(/const NAMES = \[([^\]]+)\]/);
    expect(names).not.toBeNull();
    const list = names[1].match(/"[^"]+"/g).map((entry) => entry.replace(/"/g, ""));
    expect(list.length).toBeGreaterThanOrEqual(4);
    expect(list).toContain("SAP");
    expect(list).toContain("Odoo");
  });
});
