/**
 * Full-resolution image audit report for the local-only catalogue preview.
 *
 * The builder writes this report to data/marketplace-local so a reviewer can
 * see every image that was dropped, the reason it was dropped, and how many
 * cards remain in each department. It records no rights, price, supplier or
 * source-url data.
 */

import type { CategoryTree } from "./category-tree";
import type { EvaluatedImage, ImageAuditMetrics, ImageRejectReason } from "./image-quality";
import { DUPLICATE_IMAGE, type ListedProduct } from "./seed";

export const REVIEW_NAME_PHOTO_MISMATCH = "REVIEW_NAME_PHOTO_MISMATCH" as const;

export type AuditDropReason =
  | ImageRejectReason
  | typeof REVIEW_NAME_PHOTO_MISMATCH
  | typeof DUPLICATE_IMAGE;

export type DroppedImage = {
  localFile: string;
  sourceRows: number[];
  names: string[];
  reason: AuditDropReason;
  detail: ImageAuditMetrics | null;
  /** For DUPLICATE_IMAGE: the earlier card's file this image collided with. */
  duplicateOf?: string;
};

export type DepartmentCardCount = {
  key: string;
  label: string;
  displayOrder: number;
  cardsRemaining: number;
};

export type EmptyDepartmentProductRow = {
  sourceRow: number;
  name: string;
  registryCategory: string;
  registryLabel: string | null;
  localFile: string;
  reason: "NO_CARD_IN_DEPARTMENT";
};

export type EmptyDepartment = {
  key: string;
  label: string;
  displayOrder: number;
  subcategories: string[];
  productRows: EmptyDepartmentProductRow[];
};

export type ImageAuditReport = {
  version: string;
  basis: "Full-resolution pixel audit of every listed card image";
  auditedImages: number;
  remainingImages: number;
  droppedCount: number;
  droppedImages: DroppedImage[];
  cardsRemainingByDepartment: DepartmentCardCount[];
  /** Departments present in the tree but rendering no buyer cards. */
  emptyDepartments: EmptyDepartment[];
};

export function buildImageAuditReport(input: {
  version: string;
  tree: CategoryTree;
  rows: {
    sourceRow: number;
    name: string;
    localFile: string;
    departmentKey?: string | null;
    registryCategory?: string;
    registryLabel?: string | null;
  }[];
  evaluations: Map<string, EvaluatedImage>;
  reviewHolds: Map<string, AuditDropReason>;
  /** Dropped file -> the earlier card's file it collided with. */
  duplicateDrops?: Map<string, string>;
  listed: ListedProduct[];
}): ImageAuditReport {
  const droppedImages: DroppedImage[] = [];
  const reasons = new Map<string, AuditDropReason>(input.reviewHolds);

  for (const [localFile, evaluation] of input.evaluations) {
    if (!evaluation.report.ok && evaluation.report.reason) {
      reasons.set(localFile, evaluation.report.reason);
    }
  }
  for (const [localFile] of input.duplicateDrops ?? []) {
    reasons.set(localFile, DUPLICATE_IMAGE);
  }

  for (const [localFile, reason] of reasons) {
    const referencingRows = input.rows.filter((row) => row.localFile === localFile);
    const duplicateOf = input.duplicateDrops?.get(localFile);
    droppedImages.push({
      localFile,
      sourceRows: referencingRows.map((row) => row.sourceRow),
      names: referencingRows.map((row) => row.name),
      reason,
      detail: input.evaluations.get(localFile)?.report.fullResolution ?? null,
      ...(reason === DUPLICATE_IMAGE && duplicateOf ? { duplicateOf } : {}),
    });
  }
  droppedImages.sort((a, b) => (a.sourceRows[0] ?? 0) - (b.sourceRows[0] ?? 0));

  const cardsRemainingByDepartment = input.tree.categories.map((dept) => ({
    key: dept.key,
    label: dept.en,
    displayOrder: dept.display_order,
    cardsRemaining: input.listed.filter((product) => product.departmentKey === dept.key).length,
  }));

  const emptyDepartments = cardsRemainingByDepartment
    .filter((dept) => dept.cardsRemaining === 0)
    .map((dept) => {
      const category = input.tree.categories.find((item) => item.key === dept.key);
      const productRows = input.rows
        .filter((row) => row.departmentKey === dept.key)
        .map((row) => ({
          sourceRow: row.sourceRow,
          name: row.name,
          registryCategory: row.registryCategory ?? "",
          registryLabel: row.registryLabel ?? null,
          localFile: row.localFile,
          reason: "NO_CARD_IN_DEPARTMENT" as const,
        }))
        .sort((a, b) => a.sourceRow - b.sourceRow);
      return {
        key: dept.key,
        label: dept.label,
        displayOrder: dept.displayOrder,
        subcategories: category?.sub ?? [],
        productRows,
      };
    });

  return {
    version: input.version,
    basis: "Full-resolution pixel audit of every listed card image",
    auditedImages: input.evaluations.size,
    remainingImages: input.listed.length,
    droppedCount: droppedImages.length,
    droppedImages,
    cardsRemainingByDepartment,
    emptyDepartments,
  };
}
