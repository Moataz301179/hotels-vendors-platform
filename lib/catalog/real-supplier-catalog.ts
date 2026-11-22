import 'server-only';

import catalogJson from '@/data/verified-supplier-products.json';
import { operatingCategory } from '@/lib/directory/operating-category';
import { registryCategoryMeta } from '@/lib/registry/supplier-registry';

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

/** Returns a balanced, category-diverse set without exposing source URLs to the browser. */
export function getRealSupplierProducts(limit = allProducts.length, productsPerCategory = 3) {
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
  const productsById = new Map(allProducts.map((product) => [product.id, product]));
  return ids.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
}

/** Returns supplier wordmarks only; websites and source pages stay server-side. */
export function getVerifiedSupplierMarks(limit = 24): VerifiedSupplierMark[] {
  const seen = new Set<string>();
  const marks: VerifiedSupplierMark[] = [];

  for (const product of allProducts) {
    const key = product.supplierName.trim().toLocaleLowerCase("en");
    if (!product.supplierLogo || seen.has(key)) continue;
    seen.add(key);
    marks.push({ name: product.supplierName, logo: product.supplierLogo });
    if (marks.length === limit) break;
  }

  return marks;
}

