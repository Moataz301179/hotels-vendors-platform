/**
 * Local-only seed builder for slice 1. Reads the external stage manifest and
 * local image folder, writes a self-contained seed + quarantine list and copies
 * only the images that pass the quality gate. No network, no publish, no deploy.
 *
 *   npx tsx scripts/build-marketplace-local-seed.ts
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import {
  REVIEW_NAME_PHOTO_MISMATCH,
  buildImageAuditReport,
  type AuditDropReason,
} from "../lib/marketplace-local/audit-report";
import {
  fingerprintImage,
  type ImageIdentity,
} from "../lib/marketplace-local/image-fingerprint";
import {
  buildRegistryLabelIndex,
  loadCategoryTree,
  resolveDepartmentKey,
} from "../lib/marketplace-local/category-tree";
import {
  MIN_IMAGE_DIMENSION,
  evaluateProductImage,
  type EvaluatedImage,
} from "../lib/marketplace-local/image-quality";
import {
  DUPLICATE_IMAGE,
  cleanName,
  classifySeedRows,
  crawlScore,
  type SeedRow,
} from "../lib/marketplace-local/seed";
import {
  REGISTRY_CATEGORIES,
  REGISTRY_CATEGORY_META,
} from "../lib/registry/supplier-registry";

const ROOT = process.cwd();
const MANIFEST =
  process.env.HV_LOCAL_CATALOG_MANIFEST ??
  "/Users/Moatazi/hv-work/stage-catalog/manifest.csv";
const IMAGES =
  process.env.HV_LOCAL_CATALOG_IMAGES ??
  "/Users/Moatazi/hv-work/stage-catalog/images";
const OUT = path.join(ROOT, "data", "marketplace-local");
const PHOTOS = path.join(OUT, "photos-pending-rights");
const IMAGE_AUDIT_REPORT = path.join(OUT, "image-audit-report.json");
const GENERATED_PHOTO = /^\d{5}_[a-f0-9]{10}\.jpg$/i;

/**
 * Human review holds. These are neither taxonomy guesses nor image-gate
 * failures: the named row's photo does not depict its recorded product.
 */
const REVIEW_HOLDS = new Map<string, AuditDropReason>([
  // "مجمدات" is an Arabic heading paired with a penne photo. It is held from
  // this English catalogue; no name is translated or rewritten.
  ["00959_b7539cd7a1.jpg", REVIEW_NAME_PHOTO_MISMATCH],
]);

async function main() {
  const [treeRaw, mappingRaw, csv] = await Promise.all([
    readFile(path.join(ROOT, "docs/marketplace/inputs/category-tree.json"), "utf8"),
    readFile(path.join(ROOT, "docs/marketplace/inputs/category-mapping.json"), "utf8"),
    readFile(MANIFEST, "utf8"),
  ]);

  // Structure comes from the tree; registry-label index comes from the mapping file.
  const tree = loadCategoryTree(JSON.parse(treeRaw) as unknown);
  const mapping = loadCategoryTree(JSON.parse(mappingRaw) as unknown);
  const registryLabelIndex = buildRegistryLabelIndex(mapping);
  const registryLabels: Record<string, string> = {};
  for (const code of REGISTRY_CATEGORIES) {
    registryLabels[code] = REGISTRY_CATEGORY_META[code].label;
  }

  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });
  if (parsed.errors.length > 0) {
    throw new Error(`Manifest parse errors: ${parsed.errors.length}`);
  }

  const rows: SeedRow[] = [];
  parsed.data.forEach((raw, index) => {
    const name = (raw.name ?? "").trim();
    const supplier = (raw.supplier ?? "").trim();
    // Only the 200 rows that actually carry a product name and supplier.
    if (!name || !supplier) return;
    const crawlQuality = crawlScore(Number(raw.quality_score ?? raw.crawl_quality_score));
    rows.push({
      sourceRow: index + 2, // manifest line number, header is line 1
      name,
      supplier,
      registryCategory: (raw.category ?? "").trim(),
      imageUrl: (raw.image_url ?? "").trim(),
      localFile: (raw.local_file ?? "").trim(),
      crawlQualityScore: crawlQuality,
    });
  });

  for (const [localFile] of REVIEW_HOLDS) {
    if (!rows.some((row) => row.localFile === localFile)) {
      throw new Error(`REVIEW_HOLD_NOT_FOUND: ${localFile}`);
    }
  }

  // Gate every referenced local image once. The gate audits every pixel at
  // full resolution and composites cut-outs on white before re-checking.
  const evaluations = new Map<string, EvaluatedImage>();
  for (const row of rows) {
    if (!row.localFile || evaluations.has(row.localFile)) continue;
    const source = path.join(IMAGES, row.localFile);
    evaluations.set(
      row.localFile,
      existsSync(source)
        ? await evaluateProductImage(await readFile(source))
        : { report: {
            ok: false,
            reason: "IMAGE_UNREADABLE",
            width: 0,
            height: 0,
            aspectRatio: null,
            background: "unresolved",
            checks: { minResolution: false, aspectRatio: false, background: false },
            localScore: 0,
            borderDarkFraction: null,
            transparentFraction: null,
            composited: false,
          }, bytes: Buffer.alloc(0) },
    );
  }

  // One identity per accepted image: byte hash plus perceptual fingerprint.
  // Computed from the same white-backed bytes that reach the card, so a
  // re-encoded copy still collides with its original.
  const imageIdentities = new Map<string, ImageIdentity>();
  for (const [localFile, evaluation] of evaluations) {
    if (!evaluation.report.ok || evaluation.bytes.length === 0) continue;
    imageIdentities.set(localFile, {
      byteHash: createHash("sha256").update(evaluation.bytes).digest("hex"),
      fingerprint: await fingerprintImage(evaluation.bytes),
    });
  }

  const { listed, quarantine } = classifySeedRows({
    rows,
    tree,
    registryLabelIndex,
    registryLabels,
    photoExists: (localFile) => existsSync(path.join(IMAGES, localFile)),
    imageQuality: (localFile) => evaluations.get(localFile),
    reviewHold: (row) => REVIEW_HOLDS.get(row.localFile) ?? null,
    imageIdentities,
  });

  const duplicateDrops = new Map<string, string>();
  for (const entry of quarantine) {
    if (entry.reason !== DUPLICATE_IMAGE || !entry.duplicateOf) continue;
    const row = rows.find((candidate) => candidate.sourceRow === entry.sourceRow);
    if (row) duplicateDrops.set(row.localFile, entry.duplicateOf);
  }

  await mkdir(PHOTOS, { recursive: true });
  const keptPhotos = new Set<string>();
  // Duplicate-dropped files stay on disk as audit evidence even though they
  // are no longer cards; the audit report names them and their collision.
  for (const localFile of duplicateDrops.keys()) keptPhotos.add(localFile);
  for (const product of listed) {
    const evaluation = evaluations.get(product.photoFile);
    if (!evaluation?.report.ok) continue;
    await writeFile(path.join(PHOTOS, product.photoFile), evaluation.bytes);
    keptPhotos.add(product.photoFile);
  }
  // Remove only previously generated seed photos that are no longer listed.
  for (const existing of await readdir(PHOTOS)) {
    if (GENERATED_PHOTO.test(existing) && !keptPhotos.has(existing)) {
      await unlink(path.join(PHOTOS, existing));
    }
  }

  await writeFile(
    path.join(OUT, "catalogue-seed.json"),
    `${JSON.stringify(
      {
        version: tree.version,
        source: "stage-catalog/manifest.csv (local only, not fetched)",
        published: false,
        rightsStatus: "PENDING_RIGHTS",
        localOnly: true,
        qualityGate: {
          minDimension: MIN_IMAGE_DIMENSION,
          basis: "local-image-checks",
          note: "crawl v4 quality_score (1-3) wins when present; localScore is kept for reconciliation",
        },
        products: listed,
      },
      null,
      2,
    )}\n`,
  );
  await writeFile(
    path.join(OUT, "quarantine.json"),
    `${JSON.stringify(
      {
        version: tree.version,
        note: "Rows the mapping file cannot place, rows without a real local photo, rows whose image fails the quality gate, and later cards whose image duplicates an earlier card in the same department. Never guessed.",
        entries: quarantine,
      },
      null,
      2,
    )}\n`,
  );

  const registryLabelByCode = registryLabels;
  const auditReport = buildImageAuditReport({
    version: tree.version,
    tree,
    rows: rows.map((row) => {
      const registryLabel = registryLabelByCode[row.registryCategory] ?? null;
      const departmentKey = registryLabel
        ? resolveDepartmentKey(registryLabel, registryLabelIndex)
        : null;
      return {
        sourceRow: row.sourceRow,
        name: cleanName(row.name),
        localFile: row.localFile,
        departmentKey,
        registryCategory: row.registryCategory,
        registryLabel,
      };
    }),
    evaluations,
    reviewHolds: REVIEW_HOLDS,
    duplicateDrops,
    listed,
  });
  await writeFile(IMAGE_AUDIT_REPORT, `${JSON.stringify(auditReport, null, 2)}\n`);

  const byDepartment = listed.reduce<Record<string, number>>((acc, product) => {
    acc[product.departmentKey] = (acc[product.departmentKey] ?? 0) + 1;
    return acc;
  }, {});
  const droppedByDepartmentReason: Record<string, Record<string, number>> = {};
  for (const entry of quarantine) {
    const department = entry.departmentKey ?? "unmapped";
    droppedByDepartmentReason[department] ??= {};
    droppedByDepartmentReason[department][entry.reason] =
      (droppedByDepartmentReason[department][entry.reason] ?? 0) + 1;
  }
  console.log(JSON.stringify({
    namedRows: rows.length,
    listed: listed.length,
    quarantine: quarantine.length,
    auditDroppedImages: auditReport.droppedCount,
    duplicateDrops: Object.fromEntries(duplicateDrops),
    byDepartment,
    droppedByDepartmentReason,
  }, null, 2));
}

void main();
