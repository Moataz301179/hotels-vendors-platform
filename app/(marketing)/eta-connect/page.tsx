import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { etaConnectContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Connect ETA E-Invoices | HOTELSVENDORS';
const DESCRIPTION = 'Prepare an organisation-authorised Egyptian Tax Authority e-invoicing connection and match each cleared invoice to the purchase it belongs to.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/eta-connect'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={etaConnectContent} />;
}
