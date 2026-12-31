import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { SolutionsIndexPage } from "@/components/marketing/solutions-index-page/solutions-index-page";

const TITLE = "One Procurement Record, Four Sides of the Trade";
const DESCRIPTION =
  "How hotels, suppliers, carriers and independent finance partners meet on HotelsVendors, which roles register directly and which enter through controlled onboarding.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/solutions"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SolutionsIndexPage />;
}
