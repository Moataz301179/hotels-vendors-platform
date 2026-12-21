import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { sandboxContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'HOTELSVENDORS platform walkthrough';
const DESCRIPTION = 'See the request, comparison, approval and receiving stages. Live organisation data stays behind authentication.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/sandbox'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={sandboxContent} />;
}
