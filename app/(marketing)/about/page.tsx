import type { Metadata } from "next";
import { AboutPage } from "@/components/marketing/about-page/about-page";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "About HotelsVendors | One record for Egyptian hotel procurement";
const DESCRIPTION =
  "How HotelsVendors works: hotels, suppliers, carriers and independent finance partners running purchases on one commercial record, with named approvals, receiving evidence and e-invoicing built as engineering.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/about"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <AboutPage />;
}
