import type { Metadata } from "next";
import { InvestorsPage } from "@/components/marketing/investors-page/investors-page";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "Investors | HOTELSVENDORS";
const DESCRIPTION =
  "What HotelsVendors has built and the revenue model it is designed around: a four-sided procurement network for Egyptian hospitality. Investor enquiries reach the team through the contact page.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/investors"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <InvestorsPage />;
}
