import { requireActorRole } from "@/lib/v2-auth";
import { CatalogPublicationReview } from "@/components/v2/catalog-publication-review";

export default async function CatalogReviewPage() {
  await requireActorRole(['ADMIN']);
  return <>
    <header className="workspace-page-header">
      <div className="workspace-page-header-copy">
        <div className="eyebrow">Catalogue governance</div>
        <h1>Publication review.</h1>
        <p className="workspace-page-lead muted">A Vendor's product reference stays private until an operator checks that its image and source page sit on the Vendor's verified website. Publishing records the decision and its evidence.</p>
      </div>
    </header>
    <CatalogPublicationReview />
  </>;
}
