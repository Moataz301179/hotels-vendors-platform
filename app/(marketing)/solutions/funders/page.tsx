import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { fundersContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Independent Funding Partners for Hospitality Procurement';
const DESCRIPTION = 'HOTELSVENDORS refers consented operational evidence to independent funders. Underwriting, terms and disbursement stay with the funder.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/solutions/funders'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={fundersContent} />;
}
