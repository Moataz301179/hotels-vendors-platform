import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildRegistryLabelIndex,
  loadCategoryTree,
} from "../../lib/marketplace-local/category-tree";
import { classifySeedRows, cleanName, resolveUnit, scoreProduct, type SeedRow } from "../../lib/marketplace-local/seed";

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(path.join(process.cwd(), "docs/marketplace/inputs", file), "utf8")) as unknown;

const registryLabels: Record<string, string> = {
  FOOD_BEVERAGE_BEVERAGES: "Beverages",
  FFE_FURNITURE: "Furniture, fixtures & equipment",
};

const row = (overrides: Partial<SeedRow> & { sourceRow: number }): SeedRow => ({
  name: "RONA Mango Nectar 1L Bottle",
  supplier: "Internal only",
  registryCategory: "FOOD_BEVERAGE_BEVERAGES",
  imageUrl: "https://supplier.example.com/mango.webp",
  localFile: "00001_real.jpg",
  ...overrides,
});

const classify = (rows: SeedRow[], missingPhoto = "00099_missing.jpg") =>
  classifySeedRows({
    rows,
    tree: loadCategoryTree(readJson("category-tree.json")),
    registryLabelIndex: buildRegistryLabelIndex(loadCategoryTree(readJson("category-mapping.json"))),
    registryLabels,
    photoExists: (file) => file !== missingPhoto && file.length > 0,
  });

describe("seed quarantine", () => {
  it("places only rows the mapping file can resolve", () => {
    const result = classify([
      row({ sourceRow: 2 }),
      row({ sourceRow: 3, name: "", registryCategory: "" }),
      row({ sourceRow: 4, registryCategory: "" }),
      row({ sourceRow: 5, registryCategory: "UNKNOWN_CODE" }),
      row({ sourceRow: 6, registryCategory: "FFE_FURNITURE" }),
      row({ sourceRow: 7, localFile: "00099_missing.jpg" }),
    ]);

    expect(result.listed.map((p) => p.id)).toEqual(["local-00002"]);
    expect(result.quarantine.map((q) => [q.sourceRow, q.reason])).toEqual([
      [3, "MISSING_NAME"],
      [4, "MISSING_REGISTRY_CATEGORY"],
      [5, "UNKNOWN_REGISTRY_CATEGORY"],
      [6, "UNMAPPED_REGISTRY_LABEL"],
      [7, "MISSING_LOCAL_PHOTO"],
    ]);
    expect(result.listed[0].departmentKey).toBe("beverages");
  });

  it("never invents a department for an unmapped registry label", () => {
    const result = classify([row({ sourceRow: 6, registryCategory: "FFE_FURNITURE" })]);
    expect(result.listed).toEqual([]);
    expect(result.quarantine[0].reason).toBe("UNMAPPED_REGISTRY_LABEL");
  });

  it("records listed products as local-only and pending rights with no commercial fields", () => {
    const result = classify([row({ sourceRow: 2 })]);
    expect(Object.keys(result.listed[0]).sort()).toEqual([
      "departmentKey", "id", "localOnly", "name", "photoFile", "qualityScore",
      "rightsStatus", "sourceRow", "sub", "unit",
    ]);
    expect(result.listed[0].rightsStatus).toBe("PENDING_RIGHTS");
    expect(result.listed[0].localOnly).toBe(true);
    expect(result.listed[0].qualityScore).toBe(3);
    expect(result.listed[0].unit).toBe("bottle");
  });

  it("scores and cleans names without renaming them", () => {
    expect(cleanName("  Folded   white  cotton towels  ")).toBe("Folded white cotton towels");
    expect(scoreProduct({ imageUrl: "https://x.test/a.jpg", name: "Una 10 Liter", hasLocalPhoto: true })).toBe(3);
    expect(scoreProduct({ imageUrl: "", name: "x", hasLocalPhoto: false })).toBe(0);
    expect(resolveUnit("Bin Liner Roll")).toBe("roll");
    expect(resolveUnit("Folded white cotton towels")).toBe("each");
  });
});
