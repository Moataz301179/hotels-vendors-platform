import type { Metadata } from "next";
import { SolutionsHotelsPage } from "@/components/marketing/solutions-hotels-page/solutions-hotels-page";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "Hotel procurement on one record";
const DESCRIPTION =
  "State a request once, compare supplier responses on the same line, approve by name and receive against dock evidence in the HotelsVendors hotel workspace.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/solutions/hotels"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SolutionsHotelsPage />;
}
