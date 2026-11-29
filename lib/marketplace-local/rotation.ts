/**
 * Deterministic per-category rotation for the local-only catalogue slice.
 *
 * Score preference follows tree.quality_score.rotation_rule verbatim in
 * meaning: score 3 first, then 2, then below 2 only if nothing better. Within
 * a tier the order is a stable seeded shuffle, so one window is repeatable and
 * a different window changes the selection.
 */

import type { CategoryTree } from "./category-tree";
import type { ListedProduct } from "./seed";

export type RotationSource = Pick<
  ListedProduct,
  "id" | "departmentKey" | "qualityScore"
>;

/** FNV-1a, 32-bit. Small, stable and platform-independent. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function windowHash(window: string): number {
  return hashString(`hv-local-catalogue:${window}`);
}

/**
 * Select up to `limit` products for one department. Departments are isolated:
 * an unrelated category can never be pulled into the same selection.
 */
export function rotateSelection<T extends RotationSource>(
  products: T[],
  departmentKey: string,
  window: string,
  limit = 3,
): T[] {
  if (limit <= 0) return [];
  const inDepartment = products.filter((p) => p.departmentKey === departmentKey);
  const seed = windowHash(window);
  const ordered = [...inDepartment].sort((a, b) => {
    const aHash = hashString(`${seed}|${departmentKey}|${a.id}`);
    const bHash = hashString(`${seed}|${departmentKey}|${b.id}`);
    return aHash - bHash || a.id.localeCompare(b.id);
  });

  const byScore = new Map<number, T[]>();
  for (const product of ordered) {
    const bucket = byScore.get(product.qualityScore) ?? [];
    bucket.push(product);
    byScore.set(product.qualityScore, bucket);
  }

  const selected: T[] = [];
  for (const tier of [3, 2]) {
    for (const product of byScore.get(tier) ?? []) {
      if (selected.length >= limit) return selected;
      selected.push(product);
    }
  }
  if (selected.length === 0) {
    const low = [...(byScore.get(1) ?? []), ...(byScore.get(0) ?? [])];
    for (const product of low) {
      if (selected.length >= limit) break;
      selected.push(product);
    }
  }
  return selected;
}

export type RotatedDepartment<T> = {
  key: string;
  label: string;
  displayOrder: number;
  products: T[];
};

/** Grouped by department in tree order; never one mixed row. */
export function groupRotations<T extends RotationSource>(
  tree: CategoryTree,
  products: T[],
  window: string,
  limit = 3,
): RotatedDepartment<T>[] {
  return tree.categories
    .map((dept) => ({
      key: dept.key,
      label: dept.en,
      displayOrder: dept.display_order,
      products: rotateSelection(products, dept.key, window, limit),
    }))
    .filter((group) => group.products.length > 0)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}
