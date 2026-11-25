import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";

const pageSource = readFileSync(join(process.cwd(), "app/(marketing)/suppliers/registry/page.tsx"), "utf8");

describe("public supplier registry scraped-media gate", () => {
  it("is off by default", () => {
    expect(process.env.HV_SCRAPED_SUPPLIER_MEDIA).not.toBe("1");
    expect(SCRAPED_SUPPLIER_MEDIA_ENABLED).toBe(false);
  });

  it("only passes logo and heroImage through when the gate is enabled", () => {
    expect(pageSource).toContain("SCRAPED_SUPPLIER_MEDIA_ENABLED");
    expect(pageSource).toMatch(/logo:\s*SCRAPED_SUPPLIER_MEDIA_ENABLED\s*\?/);
    expect(pageSource).toMatch(/heroImage:\s*SCRAPED_SUPPLIER_MEDIA_ENABLED\s*\?/);
    // no ungated media fallback left in the page
    expect(pageSource).not.toMatch(/^\s*(logo|heroImage):\s*visual/m);
  });

  it("keeps factual listings and website links with the gate off", async () => {
    const { default: Page } = await import("@/app/(marketing)/suppliers/registry/page");
    const tree: any = await Page({ searchParams: Promise.resolve({}) });
    const registry = tree.props.children;
    const entries = registry.props.entries as Array<{ name: string; website: string; logo: string | null; heroImage: string | null }>;
    expect(entries.length).toBe(REGISTRY_ENTRIES.length);
    expect(entries.every((e) => e.logo === null && e.heroImage === null)).toBe(true);
    expect(entries.every((e) => e.name && e.website)).toBe(true);
  });
});
