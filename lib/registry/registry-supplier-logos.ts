import registryLogosJson from "@/data/registry-supplier-logos.json";

import { getVerifiedSupplierMarks, type VerifiedSupplierMark } from "@/lib/catalog/real-supplier-catalog";

type Row = { name: string; category: string; logo: string; ink?: number };

/**
 * Real supplier wordmarks shipped with the registry (data/supplier-visuals.json),
 * round-robin across categories so the strip shows several hotel needs.
 * Only suppliers that actually ship a logo file are used; nothing generic.
 */
export function getRegistrySupplierLogos(limit = 24): VerifiedSupplierMark[] {
  const rows = (registryLogosJson as Row[]).filter((r) => !!r.logo);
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

/** Curated homepage strip: 25 well-known Egyptian hotel suppliers. Registry rows only; no new assets. */
const CURATED_HOME_SUPPLIER_NAMES = [
  "Coca-Cola Egypt",
  "Al Ahram Beverages Company (Fayrouz)",
  "Lychee Egypt",
  "SinaCola Soft Drinks Company",
  "Taiba Farms / Taiba Chicken",
  "Dainty Foods (Al-Tawheed Poultry Products)",
  "Al-Arabia Co. (Farm Freez)",
  "Foodina (Ismailia Food Industries Co.)",
  "Regina Company for Pasta Industries",
  "Egyptian Swiss Group",
  "Wakalex for Industry and Trade Co.",
  "Kazan for Detergents & Cosmetics",
  "TCL Overseas (Technical Chemical Laboratories)",
  "Intercare Egypt",
  "Flora – Pyramids Paper Mills S.A.E",
  "Dandy Tissue",
  "Nile Textile Industries",
  "Haddad Group",
  "Fathy Mahmoud - Egyptian German Porcelain",
  "Alexandria Metal Works (AMW)",
  "Compac Glass Engineering Industries S.A.E",
  "Cairo Marketing Company (CMC)",
  "KEF - Kitchen Equipment Factory",
  "Mayekawa Egypt (Mycom Egypt)",
  "Hellen's Group",
] as const;

export function getHomepageCuratedSupplierMarks(): VerifiedSupplierMark[] {
  const byName = new Map(
    (registryLogosJson as Row[])
      .filter((row) => !!row.logo)
      .map((row) => [row.name, row.logo as string]),
  );
  const marks: VerifiedSupplierMark[] = [];
  for (const name of CURATED_HOME_SUPPLIER_NAMES) {
    const logo = byName.get(name);
    if (logo) marks.push({ name, logo });
  }
  return marks;
}
