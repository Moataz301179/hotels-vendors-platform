/**
 * Pure seed classification for the local-only catalogue slice.
 *
 * The manifest's snake-case `category` is a registry code, not a tree label.
 * It is resolved through REGISTRY_CATEGORY_META's human label and then through
 * `maps_from_registry` from category-mapping.json. Anything unplaceable is
 * quarantined; nothing is bucketed by keyword or by "best guess".
 */

import {
  resolveDepartmentKey,
  type CategoryTree,
  type Department,
} from "./category-tree";

export type SeedRow = {
  sourceRow: number;
  name: string;
  supplier: string;
  registryCategory: string;
  imageUrl: string;
  localFile: string;
};

export type ListedProduct = {
  id: string;
  sourceRow: number;
  name: string;
  unit: string;
  departmentKey: string;
  sub: string | null;
  qualityScore: 0 | 1 | 2 | 3;
  photoFile: string;
  rightsStatus: "PENDING_RIGHTS";
  localOnly: true;
};

export type QuarantineReason =
  | "MISSING_NAME"
  | "MISSING_REGISTRY_CATEGORY"
  | "UNKNOWN_REGISTRY_CATEGORY"
  | "UNMAPPED_REGISTRY_LABEL"
  | "MISSING_LOCAL_PHOTO";

export type QuarantineEntry = {
  sourceRow: number;
  name: string;
  reason: QuarantineReason;
};

export type Classification = {
  listed: ListedProduct[];
  quarantine: QuarantineEntry[];
};

/** Whitespace-only cleanup. No synonyms, no renames, no invented names. */
export function cleanName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Scoring implements the three points defined by tree.quality_score.points. */
export function scoreProduct(input: {
  imageUrl: string;
  name: string;
  hasLocalPhoto: boolean;
}): 0 | 1 | 2 | 3 {
  let score = 0;
  if (input.hasLocalPhoto && /^https?:\/\//i.test(input.imageUrl.trim())) score += 1;
  const name = cleanName(input.name);
  if (/[\p{L}]/u.test(name) && name.length >= 4) score += 1;
  if (
    name.length >= 8 &&
    (/\s/.test(name) || /[\u0600-\u06FF]/.test(name))
  ) {
    score += 1;
  }
  return score as 0 | 1 | 2 | 3;
}

const CONTAINER_UNITS: { pattern: RegExp; unit: string }[] = [
  { pattern: /\bbottles?\b/i, unit: "bottle" },
  { pattern: /\bjars?\b/i, unit: "jar" },
  { pattern: /\brolls?\b/i, unit: "roll" },
  { pattern: /\b(cartons?|boxes|box)\b/i, unit: "box" },
  { pattern: /\bpacks?\b/i, unit: "pack" },
  { pattern: /\b(bags?|sacks?)\b/i, unit: "bag" },
  { pattern: /\b(kg|kilograms?)\b/i, unit: "kilogram" },
  { pattern: /\b(l|lt|litres?|liters?)\b/i, unit: "litre" },
];

/**
 * Unit comes only from an explicit token in the recorded name. "each" is a
 * real unit of measure, not a placeholder, and no quantity is invented.
 */
export function resolveUnit(name: string): string {
  for (const entry of CONTAINER_UNITS) {
    if (entry.pattern.test(name)) return entry.unit;
  }
  return "each";
}

const SUB_STOP_WORDS = new Set([
  "and", "the", "for", "with", "fresh", "chilled", "frozen", "food",
  "goods", "other", "items", "products", "supplies", "equipment", "room",
  "service", "ready", "related", "tools", "machines", "mixes", "sets",
]);

/**
 * Conservative placement against the tree's own sub-branch labels. A token
 * must be distinctive (4+ chars, not a stop word) and appear as a whole word.
 * No match means department-level only; no sub-branch is invented.
 */
export function subForProduct(name: string, department: Department): string | null {
  const haystack = ` ${name.toLowerCase()} `;
  for (const sub of department.sub) {
    const tokens = sub
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((token) => token.length >= 4 && !SUB_STOP_WORDS.has(token));
    if (tokens.some((token) => haystack.includes(` ${token} `))) return sub;
  }
  return null;
}

export function classifySeedRows(input: {
  rows: SeedRow[];
  tree: CategoryTree;
  registryLabelIndex: Map<string, string>;
  /** Registry code -> human label, from the repo's REGISTRY_CATEGORY_META. */
  registryLabels: Record<string, string>;
  photoExists: (localFile: string) => boolean;
}): Classification {
  const listed: ListedProduct[] = [];
  const quarantine: QuarantineEntry[] = [];
  const departments = new Map(input.tree.categories.map((dept) => [dept.key, dept]));

  for (const row of input.rows) {
    const name = cleanName(row.name);
    const hold = (reason: QuarantineReason) => {
      quarantine.push({ sourceRow: row.sourceRow, name, reason });
    };

    if (!name) {
      hold("MISSING_NAME");
      continue;
    }
    if (!row.registryCategory.trim()) {
      hold("MISSING_REGISTRY_CATEGORY");
      continue;
    }
    const registryLabel = input.registryLabels[row.registryCategory];
    if (!registryLabel) {
      hold("UNKNOWN_REGISTRY_CATEGORY");
      continue;
    }
    const departmentKey = resolveDepartmentKey(registryLabel, input.registryLabelIndex);
    if (!departmentKey) {
      hold("UNMAPPED_REGISTRY_LABEL");
      continue;
    }
    const department = departments.get(departmentKey);
    if (!department) {
      hold("UNMAPPED_REGISTRY_LABEL");
      continue;
    }
    if (!row.localFile || !input.photoExists(row.localFile)) {
      hold("MISSING_LOCAL_PHOTO");
      continue;
    }

    listed.push({
      id: `local-${String(row.sourceRow).padStart(5, "0")}`,
      sourceRow: row.sourceRow,
      name,
      unit: resolveUnit(name),
      departmentKey,
      sub: subForProduct(name, department),
      qualityScore: scoreProduct({
        imageUrl: row.imageUrl,
        name,
        hasLocalPhoto: true,
      }),
      photoFile: row.localFile,
      rightsStatus: "PENDING_RIGHTS",
      localOnly: true,
    });
  }

  return { listed, quarantine };
}
