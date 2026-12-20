import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "suppliersSharm";

export const metadata: Metadata = seoPageMetadata(KEY, "en");

export default function SuppliersSharmElSheikhPage() {
  return <SeoLandingPage entry={seoEntry(KEY, "en")} locale="en" path="/suppliers/sharm-el-sheikh" />;
}
