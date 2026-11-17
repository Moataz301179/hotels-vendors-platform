/**
 * Catalog ingestion CLI.
 *
 * Real supplier-catalog JSON in, verified persisted records out.
 * Usage:
 *   npx tsx scripts/catalog-ingest.ts --file data/supplier-batch.json --actor <clerk-or-user-id>
 *
 * The batch JSON shape (all fields unless marked optional):
 * {
 *   "tenantId": "...",            // required
 *   "sourceUrl": "https://...",   // required, unique
 *   "sourceType": "VENDOR_AUTHORIZED_HORECA_CATALOG" | "INTERNAL_HOSPITALITY_SPECIFICATION",
 *   "permissionStatus": "PERMITTED",
 *   "permissionNote": "how permission was obtained",
 *   "supplier": { "name","email","city","governorate","taxId?","phone?","website?","isVerified": true },
 *   "items": [{
 *     "sourceRecordKey?": "...", "name": "...", "nameAr?": "...",
 *     "category": "F_AND_B|CONSUMABLES|GUEST_SUPPLIES|FFE|SERVICES",
 *     "subcategory?": "...", "description?": "...", "unitOfMeasure?": "...",
 *     "purchaseUnit?": "...", "images?": ["https://..."],
 *     "priceEgp?": 123.45,
 *     "publish": true,          // promote to buyer-visible product
 *     "reviewedBy": "reviewer-name"
 *   }]
 * }
 *
 * Safety: refuses batches whose sourceType/permission do not satisfy the
 * buyer-visibility chain, and refuses synthetic supplier/product names.
 */

import { readFileSync } from "node:fs";
import { ingestDirectoryBatch, refusalsFor, type IngestBatch } from "../lib/directory/ingest-batch";

const args = process.argv.slice(2);
const fileIndex = args.indexOf("--file");
const actorIndex = args.indexOf("--actor");
if (fileIndex === -1 || !args[fileIndex + 1]) {
  console.error("Usage: npx tsx scripts/catalog-ingest.ts --file <batch.json> [--actor <id>]");
  process.exit(1);
}

const parsed = JSON.parse(readFileSync(args[fileIndex + 1], "utf8")) as IngestBatch;
const batch: IngestBatch = { ...parsed, actorId: actorIndex !== -1 ? args[actorIndex + 1] : null };

void (async () => {
  const refusals = refusalsFor(batch);
  if (refusals.length) {
    console.error(`Batch refused (nothing written): ${refusals.join("; ")}`);
    process.exit(2);
  }
  const result = await ingestDirectoryBatch(batch);
  console.log(JSON.stringify({ ...result, refusals, persisted: true }, null, 2));
})().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
