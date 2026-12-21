import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { contactContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Contact HOTELSVENDORS';
const DESCRIPTION = 'Contact HOTELSVENDORS about a hotel workspace, a supplier workspace, a partner enquiry, or an investor conversation.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/contact'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={contactContent} />;
}
