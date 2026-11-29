import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildRegistryLabelIndex,
  buildSidebar,
  CategoryTreeError,
  loadCategoryTree,
  normalizeRegistryLabel,
  resolveDepartmentKey,
} from "../../lib/marketplace-local/category-tree";

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(path.join(process.cwd(), "docs/marketplace/inputs", file), "utf8")) as unknown;

const tree = () => loadCategoryTree(readJson("category-tree.json"));
const mapping = () => loadCategoryTree(readJson("category-mapping.json"));

describe("category-tree loader", () => {
  it("loads 13 departments in display_order 1-13 without reordering keys", () => {
    const loaded = tree();
    expect(loaded.categories).toHaveLength(13);
    expect(loaded.categories.map((d) => d.display_order)).toEqual(
      Array.from({ length: 13 }, (_, i) => i + 1),
    );
    expect(loaded.categories.map((d) => d.key)).toEqual([
      "food-dry-goods", "fresh-chilled-frozen", "beverages", "kitchen-equipment",
      "restaurant-bar-service", "furniture-fixtures", "paper-disposables",
      "housekeeping-cleaning", "linen-textiles", "room-supplies-amenities",
      "electronics-appliances", "uniforms-workwear", "outdoor-leisure",
    ]);
    expect(loaded.categories.every((d) => d.sub.length > 0)).toBe(true);
    expect(loaded.categories.find((d) => d.key === "electronics-appliances")?.maps_from_registry).toEqual([]);
  });

  it("preserves sub-branches, registry labels and score/rotation metadata verbatim", () => {
    const loaded = tree();
    const paper = loaded.categories.find((d) => d.key === "paper-disposables");
    expect(paper?.sub).toEqual([
      "Tissues & napkins", "Kitchen paper, foil & film",
      "Disposable cups, plates & cutlery", "Food packaging & takeaway",
      "Garbage bags & bin liners",
    ]);
    expect(paper?.maps_from_registry).toEqual(["PAPER & DISPOSABLES", "FOOD PACKAGING"]);
    expect(loaded.quality_score.scale).toBe("0-3 per product");
    expect(loaded.quality_score.points).toHaveLength(3);
    expect(loaded.quality_score.rotation_rule).toMatch(/preferring score 3, fill with score 2/);
    expect(loaded.display_rules.length).toBeGreaterThan(0);
  });

  it("records held-back departments without rendering them as categories", () => {
    const loaded = tree();
    expect(loaded.held_back_until_filled).toEqual([
      "Maintenance & engineering", "Fire safety & first aid", "Office & front desk",
    ]);
    expect(loaded.categories.map((d) => d.en)).not.toContain("Maintenance & engineering");
  });

  it("sorts by display_order once and still fails closed on a non-contiguous tree", () => {
    const raw = readJson("category-tree.json") as { categories: unknown[] };
    const shuffled = JSON.parse(JSON.stringify(raw)) as typeof raw;
    shuffled.categories = [...shuffled.categories].reverse();
    expect(loadCategoryTree(shuffled).categories[0].key).toBe("food-dry-goods");

    const broken = JSON.parse(JSON.stringify(raw)) as typeof raw;
    const first = broken.categories[0] as { display_order: number };
    first.display_order = 2;
    expect(() => loadCategoryTree(broken)).toThrow(CategoryTreeError);
    expect(() => loadCategoryTree({ ...raw, categories: raw.categories.slice(0, 12) })).toThrow(
      CategoryTreeError,
    );
  });

  it("builds a registry-label index only from the mapping file", () => {
    const index = buildRegistryLabelIndex(mapping());
    expect(index.get(normalizeRegistryLabel("DRY GOODS & STAPLES"))).toBe("food-dry-goods");
    expect(resolveDepartmentKey("  dry goods and staples  ", index)).toBe("food-dry-goods");
    expect(resolveDepartmentKey("PAPER & DISPOSABLES", index)).toBe("paper-disposables");
    expect(resolveDepartmentKey("FOOD PACKAGING", index)).toBe("paper-disposables");
    expect(resolveDepartmentKey("FURNITURE, FIXTURES & EQUIPMENT", index)).toBeNull();
    expect(resolveDepartmentKey("IN-ROOM EQUIPMENT", index)).toBeNull();
    expect([...index.values()]).not.toContain("electronics-appliances");
  });

  it("fails closed on conflicting registry-label mappings", () => {
    const raw = readJson("category-mapping.json") as {
      categories: { maps_from_registry: string[] }[];
    };
    const conflicting = JSON.parse(JSON.stringify(raw)) as typeof raw;
    conflicting.categories[0].maps_from_registry = ["BEVERAGES"];
    expect(() => buildRegistryLabelIndex(loadCategoryTree(conflicting))).toThrow(
      CategoryTreeError,
    );
  });

  it("builds a sidebar in tree order and hides unfilled branches", () => {
    const sidebar = buildSidebar(tree(), [
      { departmentKey: "beverages", sub: "Tea" },
      { departmentKey: "beverages", sub: null },
      { departmentKey: "food-dry-goods", sub: "Rice, pasta & grains" },
    ]);
    expect(sidebar.map((d) => d.key)).toEqual(["food-dry-goods", "beverages"]);
    expect(sidebar[0].sub.map((s) => s.label)).toEqual(["Rice, pasta & grains"]);
    expect(sidebar[1].sub.map((s) => s.label)).toEqual(["Tea"]);
    expect(sidebar[1].productCount).toBe(2);
  });
});
