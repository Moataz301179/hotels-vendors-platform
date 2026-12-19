import type { Metadata } from "next";
import { AboutContent } from "@/components/marketing/about-content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "About HotelsVendors | Egyptian Hospitality Procurement Network";
const DESCRIPTION =
  "HotelsVendors is the Egyptian hospitality procurement network founded by Moataz Mohamed Abdel Ghani, connecting hotels, vendors, carriers and independent funders around one accountable commercial record.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/about"),
  title: { absolute: TITLE },
};

export default function AboutPage() {
  return <AboutContent />;
}
