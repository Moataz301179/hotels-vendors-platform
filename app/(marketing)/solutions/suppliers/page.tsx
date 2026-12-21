import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { suppliersContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Supplier Sourcing and Hotel RFQs';
const DESCRIPTION = 'Complete a supplier profile, publish eligible catalogue items for verification and respond to hotel requests assigned to your HOTELSVENDORS account.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/solutions/suppliers'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={suppliersContent} />;
}
