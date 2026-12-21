import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { investorsContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Investor briefing | HOTELSVENDORS';
const DESCRIPTION = 'Company profile, business model, market opportunity and partnership model for investors and strategic partners evaluating HOTELSVENDORS, a hospitality procurement network in Egypt.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/investors'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={investorsContent} />;
}
