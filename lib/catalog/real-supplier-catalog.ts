import 'server-only';

import catalogJson from '@/data/verified-supplier-products.json';
import liveCatalogJson from '@/data/catalog-3k.json';
import { operatingCategory } from '@/lib/directory/operating-category';
import { registryCategoryMeta } from '@/lib/registry/supplier-registry';
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from '@/lib/catalog/scraped-media-gate';

type HarvestedItem = {
  id: string;
  supplierName: string;
  supplierLogo: string | null;
  categoryCode: string;
  sourceCategory: string;
  productTitle: string;
  imageUrl: string;
  unitOfMeasure?: string | null;
  purchaseUnit?: string | null;
  packSize?: string | null;
};

type CatalogFile = {
  version: number;
  generatedAt: string;
  source: string;
  suppliersScanned: number;
  items: HarvestedItem[];
};

export type RealSupplierProduct = {
  id: string;
  supplierName: string;
  supplierLogo: string;
  productTitle: string;
  productImage: string;
  categoryCode: string;
  categoryLabel: string;
  operatingGroup: string;
  unitOfMeasure: string | null;
  packSize: string | null;
};

export type VerifiedSupplierMark = {
  name: string;
  logo: string;
};

const catalog = catalogJson as CatalogFile;

// Registry categories are more granular than the directory's operating areas.
const OPERATING_CATEGORY: Record<string, string> = {
  FOOD_BEVERAGE_DRY_GOODS: 'FOOD_BEVERAGE',
  FOOD_BEVERAGE_BEVERAGES: 'FOOD_BEVERAGE',
  FOOD_BEVERAGE_CHILLED_FROZEN: 'FOOD_BEVERAGE',
  HOUSEKEEPING_CLEANING_CHEMICALS: 'HOUSEKEEPING',
  HOUSEKEEPING_PAPER_DISPOSABLES: 'HOUSEKEEPING',
  TABLEWARE_BUFFET: 'TABLETOP_SERVICEWARE',
  FFE_FURNITURE: 'FFE',
  OUTDOOR_POOL: 'OUTDOOR_FURNITURE',
  STAFF_UNIFORMS: 'UNIFORMS',
  IN_ROOM_EQUIPMENT: 'GUEST_AMENITIES',
};

function toProduct(item: HarvestedItem): RealSupplierProduct | null {
  if (!item.supplierLogo || !item.imageUrl || !item.productTitle || !item.supplierName) return null;
  const meta = registryCategoryMeta(item.sourceCategory);
  const area = operatingCategory(OPERATING_CATEGORY[item.sourceCategory] ?? item.sourceCategory, item.productTitle);
  return {
    id: item.id,
    supplierName: item.supplierName,
    supplierLogo: item.supplierLogo,
    productTitle: item.productTitle,
    productImage: item.imageUrl,
    categoryCode: item.categoryCode,
    categoryLabel: meta?.label ?? item.sourceCategory.replaceAll('_', ' ').toLowerCase(),
    operatingGroup: area.group,
    unitOfMeasure: item.unitOfMeasure ?? item.purchaseUnit ?? null,
    packSize: item.packSize ?? null,
  };
}

const allProducts = catalog.items
  .flatMap((item) => {
    const product = toProduct(item);
    return product ? [product] : [];
  })
  .sort((left, right) => left.categoryLabel.localeCompare(right.categoryLabel) || left.supplierName.localeCompare(right.supplierName));

export type PublicCatalogueTotals = {
  supplierCount: number;
  productCount: number;
  updatedLabel: string;
};

/**
 * Counts from the live catalogue data file (catalog-3k.json, the same rows
 * the catalogue pages render): every row counts as a product, and suppliers
 * are the distinct supplier values among those rows. Nothing is hardcoded;
 * the numbers move with the data file at build time.
 */
export function getPublicCatalogueTotals(): PublicCatalogueTotals {
  const liveItems = (liveCatalogJson as { items?: Array<{ supplier?: string }> }).items ?? [];
  const suppliers = new Set(
    liveItems.map((item) => (item.supplier ?? "").trim().toLocaleLowerCase("en")).filter(Boolean),
  );
  const updatedLabel = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(catalog.generatedAt));

  return {
    supplierCount: suppliers.size,
    productCount: liveItems.length,
    updatedLabel,
  };
}

/** Returns a balanced, category-diverse set without exposing source URLs to the browser. */
export function getRealSupplierProducts(limit = allProducts.length, productsPerCategory = 3) {
  if (!SCRAPED_SUPPLIER_MEDIA_ENABLED) return [];
  const buckets = new Map<string, RealSupplierProduct[]>();
  for (const product of allProducts) {
    const bucket = buckets.get(product.categoryCode) ?? [];
    if (bucket.length < productsPerCategory) bucket.push(product);
    buckets.set(product.categoryCode, bucket);
  }
  const featured: RealSupplierProduct[] = [];
  let round = 0;
  while (featured.length < limit) {
    let added = false;
    for (const bucket of buckets.values()) {
      const product = bucket[round];
      if (!product) continue;
      featured.push(product);
      added = true;
      if (featured.length >= limit) break;
    }
    if (!added) break;
    round += 1;
  }
  return featured;
}

/** Returns a curated set in the exact order supplied by the caller. */
export function getRealSupplierProductsByIds(ids: readonly string[]) {
  if (!SCRAPED_SUPPLIER_MEDIA_ENABLED) return [];
  const productsById = new Map(allProducts.map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
}

/**
 * Returns supplier wordmarks only; websites and source pages stay server-side.
 * Round-robin across category labels so the stable strip represents several
 * hotel needs instead of the first alphabetical block. No registry data is
 * reordered or mutated.
 */
export function getVerifiedSupplierMarks(limit = 24): VerifiedSupplierMark[] {
  if (!SCRAPED_SUPPLIER_MEDIA_ENABLED) return [];
  const seen = new Set<string>();
  const buckets = new Map<string, VerifiedSupplierMark[]>();

  for (const product of allProducts) {
    const key = product.supplierName.trim().toLocaleLowerCase("en");
    if (!product.supplierLogo || seen.has(key)) continue;
    seen.add(key);
    const mark = { name: product.supplierName, logo: product.supplierLogo };
    const bucket = buckets.get(product.categoryLabel) ?? [];
    bucket.push(mark);
    buckets.set(product.categoryLabel, bucket);
  }

  const marks: VerifiedSupplierMark[] = [];
  let round = 0;
  while (marks.length < limit) {
    let added = false;
    for (const bucket of buckets.values()) {
      const mark = bucket[round];
      if (!mark) continue;
      marks.push(mark);
      added = true;
      if (marks.length === limit) break;
    }
    if (!added) break;
    round += 1;
  }

  return marks;
}

