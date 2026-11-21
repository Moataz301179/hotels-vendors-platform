/**
 * Solver Layer B1 — deterministic proof fixtures.
 *
 * 10 rows × 6 DNA categories = 60 rows. Suppliers are represented only by an
 * anonymous stable key and a verification flag; no supplier name, tax id,
 * source URL, price offer or hotel identity is emitted (DNA S6 / R-N1).
 *
 * `tenantId` is always supplied by the caller — never hardcoded — so every
 * fixture stays tenant-scoped (G1). The product names are generic category
 * descriptors, not scraped catalogue entries.
 */

import { createHash } from "node:crypto";

export const DNA_CATEGORIES = [
  "F&B",
  "Housekeeping",
  "Engineering",
  "Stewarding",
  "Front Office (Cards & Lockers)",
  "FF&E / OS&E",
] as const;

export type ProofFixture = {
  tenantId: string;
  category: (typeof DNA_CATEGORIES)[number];
  sku: string;
  name: string;
  /** Anonymous stable supplier key — never a name, tax id or URL. */
  supplierKey: string;
  supplierVerified: boolean;
  capacity: number;
  /** Decimal(12,2) as a string to avoid floating-point money drift. */
  cost: string;
  flags: string[];
};

const CATEGORY_ITEMS: Record<(typeof DNA_CATEGORIES)[number], string[]> = {
  "F&B": [
    "Guest coffee sachet",
    "Black tea bag",
    "Still water 500ml",
    "Sparkling water 330ml",
    "Breakfast cereal portion",
    "Granulated sugar 1kg",
    "Instant coffee jar",
    "Chocolate drink sachet",
    "Fruit juice 200ml",
    "Mineral water 1.5L",
  ],
  Housekeeping: [
    "Laundry detergent 5L",
    "All-purpose cleaner 1L",
    "Bathroom descaler 1L",
    "Floor sanitizer 5L",
    "Glass cleaner 750ml",
    "Cotton bath towel",
    "Bed linen fitted sheet",
    "Pillow case",
    "Guest soap 30g",
    "Tissue box refill",
  ],
  Engineering: [
    "LED bulb E27 9W",
    "Fluorescent tube 18W",
    "Electrical fuse 10A",
    "PVC pipe 1inch",
    "Brass tap fitting",
    "Air-filter panel",
    "Duct tape 48mm",
    "Silicone sealant",
    "Light switch 2-gang",
    "Water pump gasket",
  ],
  Stewarding: [
    "Dishwasher detergent 5L",
    "Rinse aid 5L",
    "Stainless pot 20cm",
    "Fry basket",
    "Chafing fuel can",
    "Kitchen glove heat-resistant",
    "Cutting board plastic",
    "Food container 1L",
    "Steel wool pad",
    "Grease trap sachet",
  ],
  "Front Office (Cards & Lockers)": [
    "Key card blank",
    "Key card holder",
    "Luggage tag",
    "Guest registration card",
    "Front desk receipt roll",
    "Room number plate",
    "Locker label",
    "Bell desk tag",
    "Cash drawer insert",
    "Guest folder",
  ],
  "FF&E / OS&E": [
    "Guest chair fabric",
    "Bed headboard panel",
    "Desk lamp",
    "Wall art frame",
    "Curtain fabric meter",
    "Mattress protector",
    "Minibar shelf",
    "Welcome tray",
    "Lobby plant pot",
    "Wall mirror",
  ],
};

function stableKey(tenantId: string, category: string, index: number): string {
  return createHash("sha256")
    .update(`${tenantId}|${category}|${index}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Build the 60 proof fixtures for one tenant. Every 3rd row is an unverified
 * stub (S1: never bindable); the rest are verified supplier references.
 */
export function buildProofFixtures(tenantId: string): ProofFixture[] {
  if (!tenantId) throw new Error("tenantId is required for solver fixtures (G1)");

  const rows: ProofFixture[] = [];
  for (const category of DNA_CATEGORIES) {
    CATEGORY_ITEMS[category].forEach((name, index) => {
      const verified = index % 3 !== 2;
      const sku = `PFX-${category.replace(/[^A-Z0-9]/gi, "").slice(0, 6).toUpperCase()}-${String(index + 1).padStart(2, "0")}`;
      rows.push({
        tenantId,
        category,
        sku,
        name,
        supplierKey: stableKey(tenantId, category, index),
        supplierVerified: verified,
        capacity: 100 * (index + 1),
        cost: (25 + index * 7).toFixed(2),
        flags: verified
          ? ["VERIFIED_SUPPLIER", "BINDABLE"]
          : ["UNVERIFIED_STUB", "NEVER_BINDABLE"],
      });
    });
  }
  return rows;
}

/** Row content hashed into the log key backstop — anonymous by construction. */
export function fixtureRowContent(row: ProofFixture): string {
  return [
    row.category,
    row.sku,
    row.supplierKey,
    row.supplierVerified ? "1" : "0",
    String(row.capacity),
    row.cost,
  ].join("|");
}
