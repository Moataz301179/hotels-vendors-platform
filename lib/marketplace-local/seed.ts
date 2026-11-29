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
import type { ImageIdentity } from "./image-fingerprint";
import { isDuplicateImage } from "./image-fingerprint";
import type {
  EvaluatedImage,
  ImageQualityReport,
  ImageRejectReason,
} from "./image-quality";

export const DUPLICATE_IMAGE = "DUPLICATE_IMAGE" as const;

export type SeedRow = {
  sourceRow: number;
  name: string;
  supplier: string;
  registryCategory: string;
  imageUrl: string;
  localFile: string;
  /** Optional crawl v4 hint, 1-3. Absent from the current stage manifest. */
  crawlQualityScore?: number | null;
};

export type ListedProduct = {
  id: string;
  sourceRow: number;
  name: string;
  unit: string;
  departmentKey: string;
  sub: string | null;
  /** Effective score used by rotation: crawl hint when present, else local. */
  qualityScore: 1 | 2 | 3;
  /** Recorded separately so crawl v4 and local checks can be reconciled. */
  sourceQualityScore: 1 | 2 | 3 | null;
  localQualityScore: 1 | 2 | 3;
  qualityBasis: "crawl-v4" | "local-image";
  imageQuality: ImageQualityReport;
  photoFile: string;
  rightsStatus: "PENDING_RIGHTS";
  localOnly: true;
};

export type QuarantineReason =
  | "MISSING_NAME"
  | "MISSING_REGISTRY_CATEGORY"
  | "UNKNOWN_REGISTRY_CATEGORY"
  | "UNMAPPED_REGISTRY_LABEL"
  | "MISSING_LOCAL_PHOTO"
  | "REVIEW_NAME_PHOTO_MISMATCH"
  | typeof DUPLICATE_IMAGE
  | ImageRejectReason;

export type QuarantineEntry = {
  sourceRow: number;
  name: string;
  reason: QuarantineReason;
  departmentKey?: string;
  /** For DUPLICATE_IMAGE: the earlier card's file that this row collided with. */
  duplicateOf?: string;
  detail?: {
    width: number;
    height: number;
    aspectRatio: number | null;
    borderDarkFraction: number | null;
    transparentFraction: number | null;
  };
};

export type Classification = {
  listed: ListedProduct[];
  quarantine: QuarantineEntry[];
};

/** Whitespace-only cleanup. No synonyms, no renames, no invented names. */
export function cleanName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Crawl v4 scores are 1-3; anything else (including today's empty column) is absent. */
export function crawlScore(value: unknown): 1 | 2 | 3 | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 3
    ? (value as 1 | 2 | 3)
    : null;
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
 * Unit comes only from the recorded registry name. Where the registry has no
 * explicit unit, no unit is shown: "each" is not a placeholder and no quantity
 * is invented.
 */
export function resolveUnit(name: string): string {
  for (const entry of CONTAINER_UNITS) {
    if (entry.pattern.test(name)) return entry.unit;
  }
  return "";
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
  /** Gate result for each local file, precomputed by the seed builder. */
  imageQuality: (localFile: string) => EvaluatedImage | undefined;
  /** Explicit human review holds: a named row whose photo or copy is wrong. */
  reviewHold?: (row: SeedRow) => QuarantineReason | null;
  /** Byte hash + perceptual fingerprint of each candidate image, keyed by file. */
  imageIdentities?: Map<string, ImageIdentity>;
}): Classification {
  const listed: ListedProduct[] = [];
  const quarantine: QuarantineEntry[] = [];
  const departments = new Map(input.tree.categories.map((dept) => [dept.key, dept]));

  for (const row of input.rows) {
    const name = cleanName(row.name);
    const hold = (
      reason: QuarantineReason,
      detail?: QuarantineEntry["detail"],
      departmentKey?: string,
      duplicateOf?: string,
    ) => {
      quarantine.push({
        sourceRow: row.sourceRow,
        name,
        reason,
        ...(departmentKey ? { departmentKey } : {}),
        ...(duplicateOf ? { duplicateOf } : {}),
        ...(detail ? { detail } : {}),
      });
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
    const departmentKey = resolveDepartmentKey(registryLabel, input.registryLabelIndex) ?? undefined;
    if (!departmentKey) {
      hold("UNMAPPED_REGISTRY_LABEL");
      continue;
    }
    const department = departments.get(departmentKey);
    if (!department) {
      hold("UNMAPPED_REGISTRY_LABEL", undefined, departmentKey);
      continue;
    }
    const reviewReason = input.reviewHold?.(row);
    if (reviewReason) {
      hold(reviewReason, undefined, departmentKey);
      continue;
    }
    if (!row.localFile || !input.photoExists(row.localFile)) {
      hold("MISSING_LOCAL_PHOTO", undefined, departmentKey);
      continue;
    }

    const evaluation = input.imageQuality(row.localFile);
    if (!evaluation || !evaluation.report.ok) {
      const report = evaluation?.report;
      hold(report?.reason ?? "IMAGE_UNREADABLE", report
        ? {
            width: report.width,
            height: report.height,
            aspectRatio: report.aspectRatio,
            borderDarkFraction: report.borderDarkFraction,
            transparentFraction: report.transparentFraction,
          }
        : undefined, departmentKey);
      continue;
    }

    // Only one card per department may resolve to any given image. The first
    // row in manifest/display order wins; every later collision is recorded
    // with the file it collided with instead of being silently replaced.
    const candidate = { photoFile: row.localFile, departmentKey };
    const identities = input.imageIdentities ?? new Map<string, ImageIdentity>();
    const collision = listed.find((product) => isDuplicateImage(product, candidate, identities));
    if (collision) {
      hold(DUPLICATE_IMAGE, undefined, departmentKey, collision.photoFile);
      continue;
    }

    const sourceQualityScore = crawlScore(row.crawlQualityScore);
    // A passing image always has a 1-3 local score; 0 is reserved for rejects.
    const localQualityScore = evaluation.report.localScore as 1 | 2 | 3;
    listed.push({
      id: `local-${String(row.sourceRow).padStart(5, "0")}`,
      sourceRow: row.sourceRow,
      name,
      unit: resolveUnit(name),
      departmentKey,
      sub: subForProduct(name, department),
      qualityScore: sourceQualityScore ?? localQualityScore,
      sourceQualityScore,
      localQualityScore,
      qualityBasis: sourceQualityScore ? "crawl-v4" : "local-image",
      imageQuality: evaluation.report,
      photoFile: row.localFile,
      rightsStatus: "PENDING_RIGHTS",
      localOnly: true,
    });
  }

  return { listed, quarantine };
}
