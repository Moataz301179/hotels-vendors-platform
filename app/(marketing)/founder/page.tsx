import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { founderContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'The HOTELSVENDORS story';
const DESCRIPTION = 'How HotelsVendors builds an evidence trail for hospitality purchasing, approvals and receiving across Egyptian hotels.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/founder'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={founderContent} />;
}
