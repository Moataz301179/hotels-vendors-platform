/**
 * Public evidence counts, each from its real source with no availability,
 * stock, price or status filter:
 *
 * - products: distinct `catalogId` values in the catalogue file
 *   (data/catalog-3k.json, field `catalogId`).
 * - groupCounts / foodAndBeverage: catalogue items grouped by `group`
 *   (Food + Beverages = food & beverage).
 * - registrySuppliers: the current supplier register total recorded in
 *   data/registry-snapshot.json (owner update 2026-12-29: 397 suppliers);
 *   falls back to counting data/supplier-visuals.json records when no
 *   snapshot is present.
 * - suppliersWithCatalogueRows: registry suppliers whose normalised name
 *   appears as a `supplier` on at least one catalogue row.
 * - areas: distinct catalogue `group` values holding at least one product.
 *
 * The JSON sources are imported (the standalone release bundles them) and
 * counted on each call, so the read time is the request time. No figure is
 * hardcoded in code.
 */

import catalogJson from "@/data/catalog-3k.json";
import registryJson from "@/data/supplier-visuals.json";
import snapshotJson from "@/data/registry-snapshot.json";

export type PublicCounts = {
  products: number;
  registrySuppliers: number;
  suppliersWithCatalogueRows: number;
  catalogueSuppliers: number;
  areas: number;
  groups: string[];
  /** Items per catalogue group, e.g. { Furniture: 544, Tableware: 49, Food: 219, Beverages: 73 }. */
  groupCounts: Record<string, number>;
  /** Food + Beverages group total (292 on 2026-12-29). */
  foodAndBeverage: number;
  /** Share of food & beverage that is fruit and vegetables, recorded by the owner (59%). */
  produceSharePercent: number;
  readAt: string;
};

type CatalogueItem = { catalogId?: string; supplier?: string; group?: string };
type RegistryRecord = { name?: string };
type RegistrySnapshot = { suppliers?: number; foodBeverageProduceSharePercent?: number };

const normalize = (value: string) => value.trim().toLocaleLowerCase("en");

export function getPublicCatalogueCounts(): PublicCounts {
  const items: CatalogueItem[] = (catalogJson as { items?: CatalogueItem[] }).items ?? [];
  const registryRecords: RegistryRecord[] =
    (registryJson as { suppliers?: RegistryRecord[] }).suppliers ?? [];
  const snapshot = snapshotJson as RegistrySnapshot;

  const catalogueSuppliers = new Set(
    items.map((item) => normalize(item.supplier ?? "")).filter(Boolean),
  );
  const registryNames = registryRecords
    .map((record) => normalize(record.name ?? ""))
    .filter(Boolean);
  const suppliersWithCatalogueRows = registryNames.filter((name) =>
    catalogueSuppliers.has(name),
  ).length;

  const groupCounts: Record<string, number> = {};
  for (const item of items) {
    const group = item.group;
    if (group) groupCounts[group] = (groupCounts[group] ?? 0) + 1;
  }
  const groups = Object.keys(groupCounts).sort((a, b) => a.localeCompare(b));

  return {
    products: new Set(items.map((item) => item.catalogId).filter(Boolean)).size,
    registrySuppliers:
      typeof snapshot.suppliers === "number" && snapshot.suppliers > 0
        ? snapshot.suppliers
        : registryRecords.length,
    suppliersWithCatalogueRows,
    catalogueSuppliers: catalogueSuppliers.size,
    areas: groups.length,
    groups,
    groupCounts,
    foodAndBeverage: (groupCounts.Food ?? 0) + (groupCounts.Beverages ?? 0),
    produceSharePercent:
      typeof snapshot.foodBeverageProduceSharePercent === "number"
        ? snapshot.foodBeverageProduceSharePercent
        : 0,
    readAt: new Date().toISOString(),
  };
}
