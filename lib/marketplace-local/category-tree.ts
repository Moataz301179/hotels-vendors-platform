/**
 * Local-only marketplace catalogue slice.
 *
 * Pure loader for docs/marketplace/inputs/category-tree.json and the companion
 * category-mapping.json. No DB, no network, no rendering. The 13-department
 * file is working input from Mozi: this module never renames, reorders or
 * invents taxonomy. Held-back departments are recorded, never rendered.
 */

export type Department = {
  key: string;
  en: string;
  display_order: number;
  sub: string[];
  maps_from_registry: string[];
  note?: string;
};

export type CategoryTree = {
  version: string;
  approved: string;
  display_rules: string[];
  categories: Department[];
  held_back_until_filled: string[];
  quality_score: {
    scale: string;
    points: string[];
    rotation_rule: string;
  };
};

export class CategoryTreeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CategoryTreeError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

/** Registry-label normalisation: case/punctuation/whitespace/& variants only. */
export function normalizeRegistryLabel(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Validate the input and return departments sorted once by their own
 * display_order. A non-contiguous order or duplicate key fails closed: the
 * caller must not render a partially mapped taxonomy.
 */
export function loadCategoryTree(input: unknown, expectedCount = 13): CategoryTree {
  if (!isRecord(input)) throw new CategoryTreeError("Tree must be an object");
  if (typeof input.version !== "string" || !input.version) {
    throw new CategoryTreeError("Tree version is required");
  }
  if (typeof input.approved !== "string") {
    throw new CategoryTreeError("Tree provenance string is required");
  }
  if (!isStringArray(input.display_rules)) {
    throw new CategoryTreeError("display_rules must be a string array");
  }
  if (!isStringArray(input.held_back_until_filled)) {
    throw new CategoryTreeError("held_back_until_filled must be a string array");
  }
  if (!isRecord(input.quality_score)) {
    throw new CategoryTreeError("quality_score is required");
  }
  const qs = input.quality_score;
  if (
    typeof qs.scale !== "string" ||
    !isStringArray(qs.points) ||
    typeof qs.rotation_rule !== "string"
  ) {
    throw new CategoryTreeError("quality_score is incomplete");
  }
  if (!Array.isArray(input.categories) || input.categories.length !== expectedCount) {
    throw new CategoryTreeError(`Expected ${expectedCount} departments`);
  }

  const departments: Department[] = input.categories.map((raw, index) => {
    if (!isRecord(raw)) throw new CategoryTreeError(`Department ${index} is not an object`);
    const { key, en, display_order, sub, maps_from_registry, note } = raw;
    if (typeof key !== "string" || !key) throw new CategoryTreeError(`Department ${index} has no key`);
    if (typeof en !== "string" || !en) throw new CategoryTreeError(`Department ${key} has no label`);
    if (typeof display_order !== "number" || !Number.isInteger(display_order)) {
      throw new CategoryTreeError(`Department ${key} has no integer display_order`);
    }
    if (!isStringArray(sub)) throw new CategoryTreeError(`Department ${key} has invalid sub`);
    if (!isStringArray(maps_from_registry)) {
      throw new CategoryTreeError(`Department ${key} has invalid maps_from_registry`);
    }
    if (note !== undefined && typeof note !== "string") {
      throw new CategoryTreeError(`Department ${key} has an invalid note`);
    }
    return { key, en, display_order, sub, maps_from_registry, ...(note ? { note } : {}) };
  });

  const sorted = [...departments].sort((a, b) => a.display_order - b.display_order);
  const expectedOrder = Array.from({ length: expectedCount }, (_, i) => i + 1);
  if (sorted.some((d, i) => d.display_order !== expectedOrder[i])) {
    throw new CategoryTreeError("display_order must be contiguous from 1");
  }
  if (new Set(sorted.map((d) => d.key)).size !== sorted.length) {
    throw new CategoryTreeError("Department keys must be unique");
  }
  if (sorted.some((d) => new Set(d.sub).size !== d.sub.length)) {
    throw new CategoryTreeError("Sub-branch labels must be unique within a department");
  }

  return {
    version: input.version,
    approved: input.approved,
    display_rules: [...input.display_rules],
    categories: sorted,
    held_back_until_filled: [...input.held_back_until_filled],
    quality_score: {
      scale: qs.scale,
      points: [...qs.points],
      rotation_rule: qs.rotation_rule,
    },
  };
}

/**
 * Registry label -> department key, built only from `maps_from_registry` in
 * the supplied mapping file. Conflicting labels fail closed.
 */
export function buildRegistryLabelIndex(tree: CategoryTree): Map<string, string> {
  const index = new Map<string, string>();
  for (const dept of tree.categories) {
    for (const label of dept.maps_from_registry) {
      const key = normalizeRegistryLabel(label);
      const existing = index.get(key);
      if (existing && existing !== dept.key) {
        throw new CategoryTreeError(`Registry label ${label} maps to two departments`);
      }
      index.set(key, dept.key);
    }
  }
  return index;
}

/** Returns null for anything the mapping file cannot place. Never guesses. */
export function resolveDepartmentKey(
  registryLabel: string,
  index: Map<string, string>,
): string | null {
  return index.get(normalizeRegistryLabel(registryLabel)) ?? null;
}

export type SidebarDepartment = {
  key: string;
  label: string;
  displayOrder: number;
  productCount: number;
  sub: { label: string; productCount: number }[];
};

export type SidebarListing = { departmentKey: string; sub: string | null };

/** Sidebar follows tree order; unfilled departments and sub-branches are omitted. */
export function buildSidebar(tree: CategoryTree, listed: SidebarListing[]): SidebarDepartment[] {
  return tree.categories
    .map((dept) => {
      const inDepartment = listed.filter((item) => item.departmentKey === dept.key);
      return {
        key: dept.key,
        label: dept.en,
        displayOrder: dept.display_order,
        productCount: inDepartment.length,
        sub: dept.sub
          .map((label) => ({
            label,
            productCount: inDepartment.filter((item) => item.sub === label).length,
          }))
          .filter((item) => item.productCount > 0),
      };
    })
    .filter((dept) => dept.productCount > 0 || dept.sub.length > 0);
}
