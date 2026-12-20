import { InformationPage } from "../_components/information-page";
import { publicPageMetadata } from "@/lib/seo";
export const metadata = {
  ...publicPageMetadata(
    "HOTELSVENDORS platform",
    "See the request, comparison, approval and receiving stages. Live organisation data stays behind authentication.",
    "/sandbox",
  ),
  robots: { index: false, follow: true },
};
export default function SandboxPage() { return <InformationPage eyebrow="Platform" title="See the workflow before connecting a property." body="This page explains the request, comparison, approval and receiving stages. Live organisation data stays behind authentication." primaryHref="/platform" primaryLabel="View the platform" />; }
