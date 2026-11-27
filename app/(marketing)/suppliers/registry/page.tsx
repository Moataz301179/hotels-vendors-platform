import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { REGISTRY_ENTRIES } from "@/lib/registry/registry-data";
import { supplierVisualFor, sanitizeSupplierPublicText } from "@/lib/registry/supplier-visuals";
import styles from "@/components/registry/supplier-registry.module.css";
import { SupplierRegistry } from "@/components/registry/supplier-registry";
import { SCRAPED_SUPPLIER_MEDIA_ENABLED } from "@/lib/catalog/scraped-media-gate";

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
export default async function SupplierRegistryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const initialQuery = typeof rawQuery === "string" ? rawQuery.slice(0, 120) : undefined;
  const entries = REGISTRY_ENTRIES.map((entry) => {
    const visual = supplierVisualFor(entry.id, entry.website);
    return {
      ...entry,
      city: entry.city ?? visual?.city ?? null,
      // Supplier-website logos and photos have no recorded display permission:
      // listings stay text-only unless the default-off media gate is enabled.
      logo: SCRAPED_SUPPLIER_MEDIA_ENABLED ? (visual?.logo ?? entry.logo ?? null) : null,
      heroImage: SCRAPED_SUPPLIER_MEDIA_ENABLED ? (visual ? (visual.images[0] ?? null) : (entry.heroImage ?? null)) : null,
      note: sanitizeSupplierPublicText(entry.note) ?? '',
      verificationNote: null,
    };
  });

  return (
    <div className={styles.page}>
        <SupplierRegistry entries={entries} initialQuery={initialQuery} />
    </div>
  );
}
