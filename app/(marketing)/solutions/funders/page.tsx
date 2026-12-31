import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { SolutionsFundersPage } from "@/components/marketing/solutions-funders-page/solutions-funders-page";

const TITLE = "Evidence-Led Referrals for Independent Finance Partners";
const DESCRIPTION =
  "HotelsVendors refers consented procurement evidence to independent finance partners once the record is complete. Credit decisions and disbursement stay with the funder.";

export const metadata: Metadata = {
  ...publicPageMetadata(TITLE, DESCRIPTION, "/solutions/funders"),
  title: { absolute: TITLE },
};

export default function Page() {
  return <SolutionsFundersPage />;
}
