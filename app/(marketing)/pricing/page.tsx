import { InformationPage } from "../_components/information-page";
import { publicPageMetadata } from "@/lib/seo";
export const metadata = publicPageMetadata(
  "HOTELSVENDORS commercial terms",
  "Delivery and funding terms are confirmed in writing before activation. Request a written scope for your property.",
  "/pricing",
);
export default function PricingPage() { return <InformationPage eyebrow="Commercial terms" title="Confirm the commercial model for your property." body="Delivery and funding terms are confirmed in writing before activation. Request a written scope for your property." primaryHref="/contact" primaryLabel="Request a written scope" />; }
