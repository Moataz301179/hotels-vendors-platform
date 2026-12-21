import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { solutionsContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Hospitality Procurement Network Solutions';
const DESCRIPTION = 'See how hotels, suppliers, carriers and independent funding partners use HOTELSVENDORS to connect controlled sourcing, authority and receiving evidence.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/solutions'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={solutionsContent} />;
}
