import { getPublicCatalogueCounts } from "@/lib/catalog/public-counts";
import { HomeEvidenceCountsClient } from "./home-evidence-counts-client";

/**
 * Evidence counts, server-rendered from the catalogue and registry sources
 * so the figures are in the served HTML, then refreshed on the client from
 * /api/v1/public-counts. No blank state and no hardcoded figure.
 */
export function HomeEvidenceCounts() {
  const initial = getPublicCatalogueCounts();
  return <HomeEvidenceCountsClient initial={initial} />;
}
