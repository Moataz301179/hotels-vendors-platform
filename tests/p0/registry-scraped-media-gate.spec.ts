import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";
import curated from "@/data/supplier-visuals-curated.json";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";

const pageSource = readFileSync(join(process.cwd(), "app/(marketing)/suppliers/registry/page.tsx"), "utf8");

describe("public supplier registry scraped-media gate", () => {
  it("is off by default", () => {
    expect(process.env.HV_SCRAPED_SUPPLIER_MEDIA).not.toBe("1");
    expect(SCRAPED_SUPPLIER_MEDIA_ENABLED).toBe(false);
  });

  it("only passes logo through when the gate is enabled and heroImage only from the curated allowlist", () => {
    expect(pageSource).toContain("SCRAPED_SUPPLIER_MEDIA_ENABLED");
    expect(pageSource).toMatch(/logo:\s*SCRAPED_SUPPLIER_MEDIA_ENABLED\s*\?/);
    // heroImage: curated allowlist image for manifest suppliers, gate-only fallback for the rest
    expect(pageSource).toMatch(/heroImage:\s*visual\s*\?\s*\(visual\.images\[0\]\s*\?\?\s*null\)\s*:\s*SCRAPED_SUPPLIER_MEDIA_ENABLED\s*\?/);
    expect(pageSource).not.toMatch(/^\s*logo:\s*visual/m);
  });

  it("keeps factual listings and website links with the gate off", async () => {
    const { default: Page } = await import("@/app/(marketing)/suppliers/registry/page");
    const tree: any = await Page({ searchParams: Promise.resolve({}) });
    const registry = tree.props.children;
    const entries = registry.props.entries as Array<{ name: string; website: string; logo: string | null; heroImage: string | null }>;
    expect(entries.length).toBe(REGISTRY_ENTRIES.length);
    expect(entries.every((e) => e.logo === null)).toBe(true);
    const allowlisted = (curated as { suppliers: { strict?: boolean }[] }).suppliers.filter((c) => c.strict === true).length;
    const withHero = entries.filter((e) => e.heroImage !== null);
    expect(allowlisted).toBe(14);
    expect(withHero.length).toBeLessThanOrEqual(allowlisted);
    expect(withHero.every((e) => (e.heroImage as string).startsWith("/suppliers/reg-"))).toBe(true);
    expect(entries.every((e) => e.name && e.website)).toBe(true);
  });
});
