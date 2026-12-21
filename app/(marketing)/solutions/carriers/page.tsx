import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { carriersContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Carrier Logistics Workspace for Hotel Deliveries';
const DESCRIPTION = 'Verified transport partners use HOTELSVENDORS to accept assigned movements, record shipment status and hand the dock a delivery code.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/solutions/carriers'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={carriersContent} />;
}
