import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildRegistryLabelIndex,
  loadCategoryTree,
} from "../../lib/marketplace-local/category-tree";
import type { EvaluatedImage } from "../../lib/marketplace-local/image-quality";
import {
  classifySeedRows,
  cleanName,
  crawlScore,
  resolveUnit,
  type SeedRow,
} from "../../lib/marketplace-local/seed";
import { imageMetrics, passingImageReport } from "./fixtures";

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

const passing = (localScore: 1 | 2 | 3 = 3): EvaluatedImage => ({
  bytes: Buffer.from("jpeg"),
  report: { ...passingImageReport(), localScore },
});

const failing = (): EvaluatedImage => ({
  bytes: Buffer.alloc(0),
  report: {
    ...passingImageReport(),
    ok: false,
    reason: "IMAGE_TOO_SMALL",
    width: 300,
    height: 300,
    aspectRatio: 1,
    background: "unresolved",
    checks: { minResolution: false, aspectRatio: true, background: false },
    localScore: 0,
    fullResolution: imageMetrics({ auditedPixels: 300 * 300 }),
  },
});

const classify = (
  rows: SeedRow[],
  options: {
    missingPhoto?: string;
    images?: Map<string, EvaluatedImage>;
    reviewHold?: Parameters<typeof classifySeedRows>[0]["reviewHold"];
  } = {},
) =>
  classifySeedRows({
    rows,
    tree: loadCategoryTree(readJson("category-tree.json")),
    registryLabelIndex: buildRegistryLabelIndex(loadCategoryTree(readJson("category-mapping.json"))),
    registryLabels,
    photoExists: (file) => file !== (options.missingPhoto ?? "00099_missing.jpg") && file.length > 0,
    imageQuality: (file) => options.images?.get(file) ?? passing(),
    reviewHold: options.reviewHold,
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

  it("quarantines a product whose image fails the gate and records why", () => {
    const result = classify(
      [
        row({ sourceRow: 2 }),
        row({ sourceRow: 8, name: "Tiny photo", localFile: "00008_tiny.jpg" }),
      ],
      { images: new Map([["00008_tiny.jpg", failing()]]) },
    );

    expect(result.listed.map((p) => p.id)).toEqual(["local-00002"]);
    const held = result.quarantine.find((q) => q.sourceRow === 8);
    expect(held?.reason).toBe("IMAGE_TOO_SMALL");
    expect(held?.departmentKey).toBe("beverages");
    expect(held?.detail).toMatchObject({ width: 300, height: 300 });
  });

  it("records local score and lets crawl v4 quality_score win when present", () => {
    const result = classify([
      row({ sourceRow: 2 }),
      row({ sourceRow: 9, localFile: "00009_real.jpg", crawlQualityScore: 3 }),
      row({ sourceRow: 10, localFile: "00010_real.jpg", crawlQualityScore: 0 }),
    ], { images: new Map([
      ["00001_real.jpg", passing(2)],
      ["00009_real.jpg", passing(2)],
      ["00010_real.jpg", passing(2)],
    ]) });

    expect(result.listed.map((p) => [p.qualityScore, p.qualityBasis])).toEqual([
      [2, "local-image"],
      [3, "crawl-v4"],
      [2, "local-image"],
    ]);
    expect(result.listed[0]).toMatchObject({
      sourceQualityScore: null,
      localQualityScore: 2,
    });
    expect(result.listed[1]).toMatchObject({
      sourceQualityScore: 3,
      localQualityScore: 2,
    });
  });

  it("records listed products as local-only and pending rights with no commercial fields", () => {
    const result = classify([row({ sourceRow: 2 })]);
    expect(Object.keys(result.listed[0]).sort()).toEqual([
      "departmentKey", "id", "imageQuality", "localOnly", "localQualityScore",
      "name", "photoFile", "qualityBasis", "qualityScore", "rightsStatus",
      "sourceQualityScore", "sourceRow", "sub", "unit",
    ]);
    expect(result.listed[0].rightsStatus).toBe("PENDING_RIGHTS");
    expect(result.listed[0].localOnly).toBe(true);
    expect(result.listed[0].qualityScore).toBe(3);
    expect(result.listed[0].unit).toBe("bottle");
  });

  it("cleans names without renaming them and reads only explicit units", () => {
    expect(cleanName("  Folded   white  cotton towels  ")).toBe("Folded white cotton towels");
    expect(crawlScore(2)).toBe(2);
    expect(crawlScore("3")).toBe(null);
    expect(resolveUnit("Bin Liner Roll")).toBe("roll");
    expect(resolveUnit("Folded white cotton towels")).toBe("");
    expect(resolveUnit("Scallops")).toBe("");
  });

  it("holds an explicitly reviewed name/photo mismatch and records why", () => {
    const result = classify(
      [
        row({ sourceRow: 2 }),
        row({ sourceRow: 909, name: "مجمدات", localFile: "00959_b7539cd7a1.jpg" }),
      ],
      {
        reviewHold: (candidate) =>
          candidate.localFile === "00959_b7539cd7a1.jpg"
            ? "REVIEW_NAME_PHOTO_MISMATCH"
            : null,
      },
    );

    expect(result.listed.map((p) => p.id)).toEqual(["local-00002"]);
    expect(result.quarantine.find((q) => q.sourceRow === 909)).toMatchObject({
      name: "مجمدات",
      reason: "REVIEW_NAME_PHOTO_MISMATCH",
      departmentKey: "beverages",
    });
  });
});
