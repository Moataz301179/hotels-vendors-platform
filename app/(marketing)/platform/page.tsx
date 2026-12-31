import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { platformContent } from "@/components/marketing/pain-led/content";
import { PrinciplesBand } from "@/components/marketing/platform-page/principles-band";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Hospitality Procurement Platform';
const DESCRIPTION = 'How HOTELSVENDORS connects hotel requirements, supplier sourcing, approval, fulfilment evidence and provider-controlled referrals without removing organisational authority.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/platform'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={platformContent} beforeClose={<PrinciplesBand />} />;
}
