import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";

// The public registry is now a route wrapper over a ported component, so the gate
// is asserted on the component that renders the page.
const pageSource = readFileSync(join(process.cwd(), "app/(marketing)/suppliers/registry/page.tsx"), "utf8");
const componentSource = readFileSync(join(process.cwd(), "components/marketing/company-pages/registry-page.tsx"), "utf8");

describe("public supplier registry scraped-media gate", () => {
  it("is off by default", () => {
    expect(process.env.HV_SCRAPED_SUPPLIER_MEDIA).not.toBe("1");
    expect(SCRAPED_SUPPLIER_MEDIA_ENABLED).toBe(false);
  });

  it("only passes supplier media through when the gate is enabled", () => {
    expect(pageSource).toContain("RegistryPage");
    expect(componentSource).toContain("SCRAPED_SUPPLIER_MEDIA_ENABLED");
    // a logo is rendered only behind the gate, and only when the entry carries one
    expect(componentSource).toMatch(/SCRAPED_SUPPLIER_MEDIA_ENABLED\s*&&\s*entry\.logo/);
    // no ungated logo path
    expect(componentSource).not.toMatch(/^\s*logo:\s*visual/m);
    // the ported page renders no scraped or curated supplier imagery at all
    expect(componentSource).not.toMatch(/heroImage/);
    expect(componentSource).not.toMatch(/supplier-visuals-curated/);
  });

  it("keeps factual listings and website links with the gate off", () => {
    expect(REGISTRY_ENTRIES.length).toBeGreaterThan(0);
    expect(REGISTRY_ENTRIES.every((entry) => Boolean(entry.name) && Boolean(entry.website))).toBe(true);
    // with the gate off nothing may reach a supplier media file
    expect(componentSource).not.toMatch(/<img[^>]*suppliers\/reg-/);
  });
});
