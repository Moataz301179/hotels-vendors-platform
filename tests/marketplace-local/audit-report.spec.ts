import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildImageAuditReport } from "../../lib/marketplace-local/audit-report";
import { loadCategoryTree } from "../../lib/marketplace-local/category-tree";
import type { ListedProduct } from "../../lib/marketplace-local/seed";
import { imageMetrics, passingImageReport } from "./fixtures";

const tree = () =>
  loadCategoryTree(
    JSON.parse(
      readFileSync(path.join(process.cwd(), "docs/marketplace/inputs/category-tree.json"), "utf8"),
    ) as unknown,
  );

const listed: ListedProduct[] = [{
  id: "local-00001",
  sourceRow: 1,
  name: "Good product",
  unit: "",
  departmentKey: "beverages",
  sub: null,
  qualityScore: 3,
  sourceQualityScore: null,
  localQualityScore: 3,
  qualityBasis: "local-image",
  imageQuality: passingImageReport(),
  photoFile: "good.jpg",
  rightsStatus: "PENDING_RIGHTS",
  localOnly: true,
}];

describe("full-resolution image audit report", () => {
  it("records every dropped image with its reason and remaining department counts", () => {
    const report = buildImageAuditReport({
      version: "2026-11-29",
      tree: tree(),
      rows: [
        { sourceRow: 1, name: "Good product", localFile: "good.jpg" },
        { sourceRow: 2, name: "Smeared product", localFile: "smeared.jpg" },
        { sourceRow: 3, name: "مجمدات", localFile: "mismatch.jpg" },
      ],
      evaluations: new Map([
        ["good.jpg", { bytes: Buffer.from("jpeg"), report: passingImageReport() }],
        ["smeared.jpg", {
          bytes: Buffer.alloc(0),
          report: {
            ...passingImageReport(),
            ok: false,
            reason: "COLOR_STREAK_OR_SMEAR" as const,
            localScore: 0 as const,
            fullResolution: imageMetrics({ auditedPixels: 600 * 600, whiteFraction: 0.6 }),
          },
        }],
      ]),
      reviewHolds: new Map([["mismatch.jpg", "REVIEW_NAME_PHOTO_MISMATCH" as const]]),
      listed,
    });

    expect(report.auditedImages).toBe(2);
    expect(report.remainingImages).toBe(1);
    expect(report.droppedImages).toEqual([
      expect.objectContaining({
        localFile: "smeared.jpg",
        sourceRows: [2],
        names: ["Smeared product"],
        reason: "COLOR_STREAK_OR_SMEAR",
      }),
      expect.objectContaining({
        localFile: "mismatch.jpg",
        sourceRows: [3],
        names: ["مجمدات"],
        reason: "REVIEW_NAME_PHOTO_MISMATCH",
      }),
    ]);
    expect(report.cardsRemainingByDepartment.find((d) => d.key === "beverages"))
      .toMatchObject({ cardsRemaining: 1 });
    expect(report.cardsRemainingByDepartment.find((d) => d.key === "fresh-chilled-frozen"))
      .toMatchObject({ cardsRemaining: 0 });
  });

  it("records a duplicate drop with the file it collided with", () => {
    const report = buildImageAuditReport({
      version: "2026-11-29",
      tree: tree(),
      rows: [
        { sourceRow: 1, name: "Good product", localFile: "good.jpg" },
        { sourceRow: 2, name: "Same photo", localFile: "same-photo.jpg" },
      ],
      evaluations: new Map([
        ["good.jpg", { bytes: Buffer.from("jpeg"), report: passingImageReport() }],
        ["same-photo.jpg", { bytes: Buffer.from("jpeg"), report: passingImageReport() }],
      ]),
      reviewHolds: new Map(),
      duplicateDrops: new Map([["same-photo.jpg", "good.jpg"]]),
      listed,
    });

    expect(report.droppedImages).toHaveLength(1);
    expect(report.droppedImages[0]).toMatchObject({
      localFile: "same-photo.jpg",
      names: ["Same photo"],
      reason: "DUPLICATE_IMAGE",
      duplicateOf: "good.jpg",
    });
    expect(report.remainingImages).toBe(1);
  });
});
