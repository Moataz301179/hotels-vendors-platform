import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import catalog from "@/data/approved-catalog-first200.json";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";

describe("approved catalog first 200", () => {
  it("lists only items with an image file and a name, no price or fee fields", () => {
    expect(catalog.items.length).toBeGreaterThan(150);
    for (const i of catalog.items as Array<Record<string, unknown>>) {
      expect(existsSync(join(process.cwd(), "public", String(i.image)))).toBe(true);
      expect(String(i.name).length).toBeGreaterThan(2);
      expect(Object.keys(i).some((k) => /price|fee|rate/i.test(k))).toBe(false);
    }
  });
  it("leaves the scraped-media gate off", () => {
    expect(SCRAPED_SUPPLIER_MEDIA_ENABLED).toBe(false);
  });
});
