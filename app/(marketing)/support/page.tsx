import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { SupportPage } from "@/components/marketing/support-page/support-page";

const TITLE = "Support | HotelsVendors";
const DESCRIPTION =
  "Open a hotel or supplier workspace, finish organisation setup, fix access, and install HOVIN directly. Self-serve answers first; the team reads support@hotelsvendors.com.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/support"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SupportPage />;
}
