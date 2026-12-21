import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { gettingStartedContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Before you join | HOTELSVENDORS';
const DESCRIPTION = 'Understand HOTELSVENDORS organisation onboarding, role boundaries and the first sourcing workflow.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/getting-started'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={gettingStartedContent} />;
}
