import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";
import { SupplierRegistry } from "@/components/registry/supplier-registry";

export const metadata: Metadata = publicPageMetadata(
  "Supplier Registry — Hospitality suppliers in Egypt",
  "Browse real Egyptian hospitality suppliers across the consumables hotels reorder every week: food and beverage, cleaning, guest amenities, linen and packaging.",
  "/suppliers/registry",
);

/**
 * Public supplier registry.
 *
 * Entries are public references to supplier websites. Verification is a
 * legitimacy badge only (real, operating business — not spam); it is never a
 * funding approval, a price check or an HV endorsement.
 */
export default function SupplierRegistryPage() {
  // Merged, deduplicated registry: owner-confirmed seed + machine-evidenced
  // imports. All remain public company references pending human review.
  const entries = REGISTRY_ENTRIES;

  return (
    <main className="hv-public-page">
      <section className="hv-public-section" style={{ paddingTop: 72 }}>
        <div className="shell">
          <SupplierRegistry entries={entries} />
        </div>
      </section>
    </main>
  );
}
