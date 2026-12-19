import { InformationPage } from "../_components/information-page";
import { publicPageMetadata } from "@/lib/seo";
export const metadata = publicPageMetadata(
  "The HOTELSVENDORS story",
  "How HotelsVendors builds an evidence trail for hospitality purchasing, approvals and receiving across Egyptian hotels.",
  "/founder",
);
export default function FounderPage() { return <InformationPage eyebrow="The work behind the network" title="Build the evidence trail with the team." body="The product is being developed around practical hospitality operations: clear requirements, accountable approvals and a record of what was actually received." />; }
