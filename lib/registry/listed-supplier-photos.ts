import curatedJson from "@/data/supplier-visuals-curated.json";
import { supplierImageFor } from "@/lib/registry/supplier-visuals";

export type ListedSupplierPhoto = { name: string; image: string };

/**
 * The reviewed supplier allowlist (decision "keep", strict true) with the photo
 * the registry already ships for each. Goes through supplierImageFor, so the
 * scraped-media gate and its rules stay as they are. Suppliers without a
 * shipped photo are left out.
 */
export function getListedSupplierPhotos(): ListedSupplierPhoto[] {
  const rows = (curatedJson as { suppliers: { id: string; name: string; decision: string; strict?: boolean }[] }).suppliers;
  const out: ListedSupplierPhoto[] = [];
  for (const r of rows) {
    if (r.decision !== "keep" || r.strict !== true) continue;
    const image = supplierImageFor(r.id);
    if (image) out.push({ name: r.name, image });
  }
  return out;
}
