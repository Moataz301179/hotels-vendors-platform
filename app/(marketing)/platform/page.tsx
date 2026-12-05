import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { PlatformPage } from "@/components/marketing/company-pages/platform-page";
import "../company-pages.css";

export const metadata: Metadata = publicPageMetadata(
  'Hospitality Procurement Platform',
  'Explore how HOTELSVENDORS connects hotel requirements, Vendor sourcing, fulfillment evidence and provider-controlled referrals without removing organizational authority.',
  '/platform',
);

export default function Platform() {
  return <PlatformPage />;
}
