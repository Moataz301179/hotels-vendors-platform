import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";
import { RegistryPage } from "@/components/marketing/company-pages/registry-page";
import "../../company-pages.css";

export const metadata: Metadata = publicPageMetadata(
  "Supplier registry. Hospitality suppliers in Egypt",
  "Browse real Egyptian hospitality suppliers across the consumables hotels reorder every week: food and beverage, cleaning chemicals, guest amenities, linen and packaging.",
  "/suppliers/registry",
);

/**
 * Public supplier registry, ported to the company-pages design.
 *
 * Entries are public references to supplier websites. Verification is a
 * legitimacy badge only (real, operating business, not spam); it is never a
 * funding approval, a price check or an HV endorsement.
 */
export default async function SupplierRegistryRoute({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  return <RegistryPage entries={REGISTRY_ENTRIES} initialQuery={params.q ?? ""} />;
}
