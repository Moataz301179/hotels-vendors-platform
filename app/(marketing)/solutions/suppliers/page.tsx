import type { Metadata } from "next";
import { SolutionsSuppliersPage } from "@/components/marketing/solutions-suppliers-page/solutions-suppliers-page";
import { publicPageMetadata } from "@/lib/seo";

const TITLE = "Fixed-price supply for hotel requests";
const DESCRIPTION =
  "Answer granted hotel requests with fixed prices and available quantities, prepare from the phone and invoice into an ETA-ready record on HotelsVendors.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/solutions/suppliers"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SolutionsSuppliersPage />;
}
