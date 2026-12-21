import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { pricingContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Commercial terms | HOTELSVENDORS';
const DESCRIPTION = 'Understand what HotelsVendors provides, what stays with the organisation and the licensed funder, and what must be agreed in writing before activation.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/pricing'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={pricingContent} />;
}
