import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "company";

export const metadata: Metadata = seoPageMetadata(KEY, "en");

export default function CompanyPage() {
  return <SeoLandingPage entry={seoEntry(KEY, "en")} locale="en" path="/company" />;
}
