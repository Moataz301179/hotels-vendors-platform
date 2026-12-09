/**
 * Public evidence counts, each from its real source with no availability,
 * stock, price or status filter:
 *
 * - products: distinct `catalogId` values in the catalogue file
 *   (data/catalog-3k.json, field `catalogId`).
 * - registrySuppliers: every record in the supplier registry
 *   (data/supplier-visuals.json, `suppliers` array).
 * - suppliersWithCatalogueRows: registry suppliers whose normalised name
 *   appears as a `supplier` on at least one catalogue row.
 * - areas: distinct catalogue `group` values holding at least one product.
 *
 * The JSON sources are imported (the standalone release bundles them) and
 * counted on each call, so the read time is the request time. No figure is
 * hardcoded anywhere.
 */

import catalogJson from "@/data/catalog-3k.json";
import registryJson from "@/data/supplier-visuals.json";

export type PublicCounts = {
  products: number;
  registrySuppliers: number;
  suppliersWithCatalogueRows: number;
  catalogueSuppliers: number;
  areas: number;
  groups: string[];
  readAt: string;
};

type CatalogueItem = { catalogId?: string; supplier?: string; group?: string };
type RegistryRecord = { name?: string };

const normalize = (value: string) => value.trim().toLocaleLowerCase("en");

export function getPublicCatalogueCounts(): PublicCounts {
  const items: CatalogueItem[] = (catalogJson as { items?: CatalogueItem[] }).items ?? [];
  const registryRecords: RegistryRecord[] =
    (registryJson as { suppliers?: RegistryRecord[] }).suppliers ?? [];

  const catalogueSuppliers = new Set(
    items.map((item) => normalize(item.supplier ?? "")).filter(Boolean),
  );
  const registryNames = registryRecords
    .map((record) => normalize(record.name ?? ""))
    .filter(Boolean);
  const suppliersWithCatalogueRows = registryNames.filter((name) =>
    catalogueSuppliers.has(name),
  ).length;

  const groups = [
    ...new Set(
      items.map((item) => item.group).filter((group): group is string => Boolean(group)),
    ),
  ].sort((a, b) => a.localeCompare(b));

  return {
    products: new Set(items.map((item) => item.catalogId).filter(Boolean)).size,
    registrySuppliers: registryRecords.length,
    suppliersWithCatalogueRows,
    catalogueSuppliers: catalogueSuppliers.size,
    areas: groups.length,
    groups,
    readAt: new Date().toISOString(),
  };
}
