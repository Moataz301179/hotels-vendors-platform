import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadCategoryTree } from "../../lib/marketplace-local/category-tree";
import { groupRotations, rotateSelection, windowHash } from "../../lib/marketplace-local/rotation";

type Item = { id: string; departmentKey: string; qualityScore: 0 | 1 | 2 | 3 };
const item = (id: string, departmentKey: string, qualityScore: Item["qualityScore"]): Item => ({
  id, departmentKey, qualityScore,
});
const tree = () =>
  loadCategoryTree(
    JSON.parse(
      readFileSync(path.join(process.cwd(), "docs/marketplace/inputs/category-tree.json"), "utf8"),
    ) as unknown,
  );

describe("rotation", () => {
  it("is deterministic inside a window and changes across windows", () => {
    const products = Array.from({ length: 6 }, (_, i) => item(`p${i}`, "beverages", 3));
    const first = rotateSelection(products, "beverages", "2026-11-29", 3);
    const again = rotateSelection(products, "beverages", "2026-11-29", 3);
    expect(again.map((p) => p.id)).toEqual(first.map((p) => p.id));

    const signatures = new Set<string>();
    for (let day = 1; day <= 14; day += 1) {
      const window = `2026-12-${String(day).padStart(2, "0")}`;
      signatures.add(rotateSelection(products, "beverages", window, 3).map((p) => p.id).join(","));
    }
    expect(signatures.size).toBeGreaterThan(1);
    expect(windowHash("a")).not.toBe(windowHash("b"));
  });

  it("prefers score 3 before using score 2", () => {
    const products = [
      ...Array.from({ length: 5 }, (_, i) => item(`three-${i}`, "food-dry-goods", 3)),
      ...Array.from({ length: 3 }, (_, i) => item(`two-${i}`, "food-dry-goods", 2)),
    ];
    const selected = rotateSelection(products, "food-dry-goods", "seed-1", 4);
    expect(selected).toHaveLength(4);
    expect(selected.every((p) => p.qualityScore === 3)).toBe(true);
  });

  it("puts a crawl v4 score 3 ahead of local scores below 3", () => {
    const products = [
      { ...item("crawl-three", "beverages", 3), qualityBasis: "crawl-v4" as const },
      { ...item("local-two-a", "beverages", 2), qualityBasis: "local-image" as const },
      { ...item("local-two-b", "beverages", 2), qualityBasis: "local-image" as const },
    ];
    expect(rotateSelection(products, "beverages", "crawl-first", 3).map((p) => p.id)).toEqual([
      "crawl-three",
      "local-two-a",
      "local-two-b",
    ]);
  });

  it("fills the remainder with score 2 when score 3 is insufficient", () => {
    const products = [
      item("three", "beverages", 3),
      ...Array.from({ length: 3 }, (_, i) => item(`two-${i}`, "beverages", 2)),
    ];
    const selected = rotateSelection(products, "beverages", "seed-2", 3);
    expect(selected).toHaveLength(3);
    expect(selected.filter((p) => p.qualityScore === 3)).toHaveLength(1);
    expect(selected.filter((p) => p.qualityScore === 2)).toHaveLength(2);
  });

  it("shows below-2 products only when nothing better exists", () => {
    const withBetter = [
      item("three", "linen-textiles", 3),
      item("low-1", "linen-textiles", 1),
      item("low-2", "linen-textiles", 0),
    ];
    expect(rotateSelection(withBetter, "linen-textiles", "seed-3", 3).map((p) => p.id)).toEqual([
      "three",
    ]);

    const onlyLow = [
      item("low-1", "linen-textiles", 1),
      item("low-2", "linen-textiles", 0),
    ];
    expect(rotateSelection(onlyLow, "linen-textiles", "seed-3", 2)).toHaveLength(2);
  });

  it("isolates departments and orders groups by display_order", () => {
    const products = [
      item("b1", "beverages", 3), item("b2", "beverages", 3),
      item("f1", "food-dry-goods", 3),
    ];
    const groups = groupRotations(tree(), products, "seed-4", 3);
    expect(groups.map((g) => g.key)).toEqual(["food-dry-goods", "beverages"]);
    expect(groups[0].products.map((p) => p.id)).toEqual(["f1"]);
    expect(groups[1].products.every((p) => p.departmentKey === "beverages")).toBe(true);
    expect(rotateSelection(products, "kitchen-equipment", "seed-4", 3)).toEqual([]);
  });
});
