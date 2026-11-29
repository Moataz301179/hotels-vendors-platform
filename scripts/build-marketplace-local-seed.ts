/**
 * Local-only seed builder for slice 1. Reads the external stage manifest and
 * local image folder, writes a self-contained seed + quarantine list and copies
 * only the images that are actually listed. No network, no publish, no deploy.
 *
 *   npx tsx scripts/build-marketplace-local-seed.ts
 */

import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import {
  buildRegistryLabelIndex,
  loadCategoryTree,
} from "../lib/marketplace-local/category-tree";
import { classifySeedRows, type SeedRow } from "../lib/marketplace-local/seed";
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
    rows.push({
      sourceRow: index + 2, // manifest line number, header is line 1
      name,
      supplier,
      registryCategory: (raw.category ?? "").trim(),
      imageUrl: (raw.image_url ?? "").trim(),
      localFile: (raw.local_file ?? "").trim(),
    });
  });

  const { listed, quarantine } = classifySeedRows({
    rows,
    tree,
    registryLabelIndex,
    registryLabels,
    photoExists: (localFile) => existsSync(path.join(IMAGES, localFile)),
  });

  await mkdir(PHOTOS, { recursive: true });
  for (const product of listed) {
    await copyFile(path.join(IMAGES, product.photoFile), path.join(PHOTOS, product.photoFile));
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
        note: "Rows the mapping file cannot place, or rows without a real local photo. Never guessed.",
        entries: quarantine,
      },
      null,
      2,
    )}\n`,
  );

  const byDepartment = listed.reduce<Record<string, number>>((acc, product) => {
    acc[product.departmentKey] = (acc[product.departmentKey] ?? 0) + 1;
    return acc;
  }, {});
  console.log(JSON.stringify({ namedRows: rows.length, listed: listed.length, quarantine: quarantine.length, byDepartment }, null, 2));
}

void main();
