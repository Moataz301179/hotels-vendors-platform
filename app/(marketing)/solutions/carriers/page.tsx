import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { SolutionsCarriersPage } from "@/components/marketing/solutions-carriers-page/solutions-carriers-page";

const TITLE = "Carrier Partner Onboarding for Scheduled Hotel Deliveries";
const DESCRIPTION =
  "Logistics partners join HotelsVendors through controlled onboarding, accept assigned movements and record the scheduled-delivery workflow hotel docks receive against.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/solutions/carriers"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SolutionsCarriersPage />;
}
