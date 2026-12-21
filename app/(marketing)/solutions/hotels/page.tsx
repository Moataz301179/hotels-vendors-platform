import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { hotelsContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Hotel Procurement and Group Purchasing';
const DESCRIPTION = 'Bring purchasing demand together across your hotel organisation, compare supplier quotes and follow approvals in HOTELSVENDORS.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/solutions/hotels'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={hotelsContent} />;
}
