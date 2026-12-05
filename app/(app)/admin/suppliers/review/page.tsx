import { requireActorRole } from "@/lib/v2-auth";
import { SupplierVerificationReview } from "@/components/v2/supplier-verification-review";
import { SupplierCreditReview } from "@/components/v2/supplier-credit-review";

export default async function SupplierVerificationPage() {
  await requireActorRole(['ADMIN']);
  return <>
    <header className="workspace-page-header">
      <div className="workspace-page-header-copy">
        <div className="eyebrow">Trust &amp; access</div>
        <h1>Vendor verification review.</h1>
        <p className="workspace-page-lead muted">A self-registered Vendor reaches this queue unverified. Verification is a human decision recorded with its evidence, and it is what allows the Vendor to list stock and trade.</p>
      </div>
    </header>
    <SupplierVerificationReview />
    <SupplierCreditReview />
  </>;
}
