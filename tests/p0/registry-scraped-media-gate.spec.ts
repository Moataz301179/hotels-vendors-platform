import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";

// The public registry is now a route wrapper over a ported component, so the gate
// is asserted on the component that renders the page.
const pageSource = readFileSync(join(process.cwd(), "app/(marketing)/suppliers/registry/page.tsx"), "utf8");
const componentSource = readFileSync(join(process.cwd(), "components/marketing/company-pages/registry-page.tsx"), "utf8");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (full.includes("/catalog")) continue; // catalogue surfaces keep their images
      out.push(...walk(full));
    } else if (full.endsWith(".tsx") || full.endsWith(".ts")) out.push(full);
  }
  return out;
}

describe("public supplier registry scraped-media gate", () => {
  it("is off by default", () => {
    expect(process.env.HV_SCRAPED_SUPPLIER_MEDIA).not.toBe("1");
    expect(SCRAPED_SUPPLIER_MEDIA_ENABLED).toBe(false);
  });

  it("renders initials only, with no supplier imagery on the marketing page", () => {
    expect(pageSource).toContain("RegistryPage");
    // the gate no longer reaches this page at all: no logo, no hero, no image tag
    expect(componentSource).not.toContain("SCRAPED_SUPPLIER_MEDIA_ENABLED");
    expect(componentSource).not.toMatch(/entry\.logo/);
    expect(componentSource).not.toMatch(/^\s*logo:\s*visual/m);
    expect(componentSource).not.toMatch(/heroImage/);
    expect(componentSource).not.toMatch(/supplier-visuals-curated/);
  });

  it("no marketing component renders a supplier-owned or catalogue image path", () => {
    const files = [...walk("app/(marketing)"), ...walk("components/marketing")];
    const offenders = files.filter((f) =>
      /["']\/(?:catalog|catalog-approved|catalog-approved-3k|assets\/suppliers)\//.test(readFileSync(f, "utf8")) ||
      /%(?:2F|2f)(?:catalog|catalog-approved|catalog-approved-3k|assets%(?:2F|2f)suppliers)%(?:2F|2f)/.test(readFileSync(f, "utf8")) ||
      /<Image[^>]*src=\{\s*(?:mark|supplier|entry|row|item|product|area)\.[a-zA-Z]*[Ll]ogo\b/.test(readFileSync(f, "utf8")) ||
      /<Image[^>]*src=\{\s*(?:mark|supplier|entry|row|item|area)\.(?:image|photo|heroImage)\b/.test(readFileSync(f, "utf8")),
    );
    expect(offenders, offenders.join(", ")).toEqual([]);
  });

  it("keeps factual listings and website links with the gate off", () => {
    expect(REGISTRY_ENTRIES.length).toBeGreaterThan(0);
    expect(REGISTRY_ENTRIES.every((entry) => Boolean(entry.name) && Boolean(entry.website))).toBe(true);
    // with the gate off nothing may reach a supplier media file
    expect(componentSource).not.toMatch(/<img[^>]*suppliers\/reg-/);
  });
});
