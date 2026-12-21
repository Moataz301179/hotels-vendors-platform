import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { walkthroughContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'HOTELSVENDORS workflow walkthrough';
const DESCRIPTION = 'Follow the real HOTELSVENDORS hospitality sourcing workflow from requirement to receiving.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/walkthrough'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={walkthroughContent} />;
}
