import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { aboutContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'About HotelsVendors | Egyptian Hospitality Procurement Network';
const DESCRIPTION = 'HotelsVendors is the Egyptian hospitality procurement network connecting hotels, suppliers, carriers and independent funders around one accountable commercial record.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/about'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={aboutContent} />;
}
