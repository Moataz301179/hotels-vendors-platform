import { NextResponse } from "next/server";
import { getPublicCatalogueCounts } from "@/lib/catalog/public-counts";

/**
 * Public aggregate counts for the homepage evidence block, read from the
 * catalogue and supplier registry at request time. Counts only:
 * - products: distinct catalogId values in the catalogue, unfiltered;
 * - registrySuppliers: every supplier record in the registry;
 * - suppliersWithCatalogueRows: registry suppliers with at least one
 *   catalogue row;
 * - areas: catalogue groups holding at least one product.
 * No row-level data leaves this route.
 */
export async function GET() {
  const counts = getPublicCatalogueCounts();
  return NextResponse.json(counts, {
    headers: { "Cache-Control": "no-store" },
  });
}
