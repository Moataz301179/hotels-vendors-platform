import supplierVisualsJson from "@/data/supplier-visuals.json";

import { getVerifiedSupplierMarks, type VerifiedSupplierMark } from "@/lib/catalog/real-supplier-catalog";

type Row = { id: string; name: string; category: string; logo?: string | null };

/**
 * Real supplier wordmarks shipped with the registry (data/supplier-visuals.json),
 * round-robin across categories so the strip shows several hotel needs.
 * Only suppliers that actually ship a logo file are used; nothing generic.
 */
export function getRegistrySupplierLogos(limit = 24): VerifiedSupplierMark[] {
  const rows = ((supplierVisualsJson as { suppliers?: Row[] }).suppliers ?? []).filter((r) => !!r.logo);
  const buckets = new Map<string, VerifiedSupplierMark[]>();
  for (const row of rows) {
    const bucket = buckets.get(row.category) ?? [];
    bucket.push({ name: row.name, logo: row.logo as string });
    buckets.set(row.category, bucket);
  }
  const out: VerifiedSupplierMark[] = [];
  let round = 0;
  while (out.length < limit) {
    let added = false;
    for (const bucket of buckets.values()) {
      const mark = bucket[round];
      if (!mark) continue;
      out.push(mark);
      added = true;
      if (out.length === limit) break;
    }
    if (!added) break;
    round += 1;
  }
  return out;
}

/** Verified marks when the scraped-media gate allows them, otherwise the registry own logos. */
export function getHomepageSupplierMarks(limit = 24): VerifiedSupplierMark[] {
  const verified = getVerifiedSupplierMarks(limit);
  return verified.length ? verified : getRegistrySupplierLogos(limit);
}
