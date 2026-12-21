import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { hotelsJoinContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Join HOTELSVENDORS as a hotel';
const DESCRIPTION = "Create a HOTELSVENDORS hotel workspace to bring your organisation's purchasing activity together.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/hotels/join'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={hotelsJoinContent} />;
}
