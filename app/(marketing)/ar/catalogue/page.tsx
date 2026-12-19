import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "catalogue";

export const metadata: Metadata = seoPageMetadata(KEY, "ar");

export default function ArabicCataloguePage() {
  return <SeoLandingPage entry={seoEntry(KEY, "ar")} locale="ar" path="/catalogue" />;
}
