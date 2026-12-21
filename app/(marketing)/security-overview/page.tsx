import type { Metadata } from "next";
import { PainLedPage } from "@/components/marketing/pain-led/pain-led-page";
import { securityContent } from "@/components/marketing/pain-led/content";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = 'Security, Tenant Access and Audit Controls';
const DESCRIPTION = 'Learn how HOTELSVENDORS scopes organisation access, enforces role checks and supports review of audit records. No security certification is claimed.';

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, '/security-overview'),
  title: { absolute: TITLE },
};

export default function Page() {
  return <PainLedPage content={securityContent} />;
}
