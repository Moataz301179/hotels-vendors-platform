import manifestJson from '@/data/supplier-visuals.json';
import curatedJson from '@/data/supplier-visuals-curated.json';
import { operatingCategory } from '@/lib/directory/operating-category';
import type { RegistryCategory } from '@/lib/registry/supplier-registry';
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from '@/lib/catalog/scraped-media-gate';

export type SupplierVisualStatus = 'downloaded' | 'existing-local' | 'pending' | 'failed';

export type SupplierVisual = {
  id: string;
  name: string;
  website: string;
  websiteHost: string;
  category: string | null;
  city: string | null;
  logo: string | null;
  images: string[];
  sourcePage: string | null;
  sourceImageUrl: string | null;
  status: SupplierVisualStatus;
  fetchedAt: string;
  description?: string | null;
};

type SupplierVisualManifest = {
  version: number;
  generatedAt: string;
  supplierCount: number;
  withImages: number;
  downloaded: number;
  suppliers: SupplierVisual[];
};

const manifest = manifestJson as SupplierVisualManifest;
// Reviewed pass: only suppliers whose first image was kept show a photo. Rejected or unreviewed fall back to the category image or a neutral tile.
const keptIds = new Set(
  (curatedJson as { suppliers: { id: string; decision: string; strict?: boolean }[] }).suppliers.filter((c) => c.decision === 'keep' && c.strict === true).map((c) => c.id),
);
function curate(visual: SupplierVisual): SupplierVisual {
  return keptIds.has(visual.id) ? { ...visual, images: visual.images.slice(0, 1) } : { ...visual, images: [] };
}
const byId = new Map(manifest.suppliers.map((supplier) => [supplier.id, supplier]));
const byHost = new Map(manifest.suppliers.map((supplier) => [supplier.websiteHost, supplier]));

function normalizeHost(value: string | null | undefined) {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

export function supplierVisualFor(id: string, website?: string | null) {
  const visual = byId.get(id) ?? byHost.get(normalizeHost(website) ?? '') ?? null;
  if (!visual) return visual;
  // Only the allowlisted (strict) photos ship to the public site; they are release assets. Logos and everything else stay behind the gate.
  if (SCRAPED_SUPPLIER_MEDIA_ENABLED) return curate(visual);
  return { ...visual, logo: null, images: curate(visual).images };
}

export function supplierImageFor(id: string, website?: string | null) {
  return supplierVisualFor(id, website)?.images[0] ?? null;
}

export function supplierVisualsWithImages() {
  if (!SCRAPED_SUPPLIER_MEDIA_ENABLED) return [];
  return manifest.suppliers.filter((supplier) => keptIds.has(supplier.id) && supplier.images.length > 0).map(curate);
}

const REGISTRY_GROUP: Record<RegistryCategory, string> = {
  FOOD_BEVERAGE_DRY_GOODS: 'Restaurants & bars',
  FOOD_BEVERAGE_BEVERAGES: 'Restaurants & bars',
  FOOD_BEVERAGE_CHILLED_FROZEN: 'Restaurants & bars',
  HOUSEKEEPING_CLEANING_CHEMICALS: 'Housekeeping & laundry',
  HOUSEKEEPING_PAPER_DISPOSABLES: 'Housekeeping & laundry',
  GUEST_AMENITIES: 'Guest rooms & amenities',
  LINEN_TEXTILES: 'Housekeeping & laundry',
  PACKAGING_DISPOSABLES: 'Restaurants & bars',
  COMMERCIAL_KITCHEN: 'Restaurants & bars',
  TABLEWARE_BUFFET: 'Restaurants & bars',
  FFE_FURNITURE: 'Furniture, fixtures & outdoor',
  STAFF_UNIFORMS: 'Uniforms & workwear',
  OUTDOOR_POOL: 'Furniture, fixtures & outdoor',
  IN_ROOM_EQUIPMENT: 'Guest rooms & amenities',
};

export function supplierVisualOperatingGroup(supplier: SupplierVisual) {
  if (supplier.category && supplier.category in REGISTRY_GROUP) return REGISTRY_GROUP[supplier.category as RegistryCategory];
  return operatingCategory(supplier.category).group;
}

export function supplierVisualsForOperatingGroup(group: string) {
  return supplierVisualsWithImages().filter((supplier) => supplierVisualOperatingGroup(supplier) === group);
}

const INTERNAL_NOTE_PATTERN = /(?:listed in yellow pages|official site checked|checked\s+20\d\d[-/]\d|scrapegraphai|observed product records|no automatic publication|site content references|site states|site has|site describes|listed in)/i;

/** Public supplier cards carry commercial identity only, never crawler evidence. */
export function sanitizeSupplierPublicText(value: string | null | undefined) {
  if (!value) return null;
  const clean = value
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence && !INTERNAL_NOTE_PATTERN.test(sentence))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean || INTERNAL_NOTE_PATTERN.test(clean)) return null;
  return clean.slice(0, 180);
}
