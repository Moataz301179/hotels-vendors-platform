import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { supportContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Support | HOTELSVENDORS';
const DESCRIPTION = 'How to open a HotelsVendors workspace, finish organisation setup, and get help with access.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/support'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={supportContent} />;
}
