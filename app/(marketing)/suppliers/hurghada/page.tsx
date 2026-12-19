import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "suppliersHurghada";

export const metadata: Metadata = seoPageMetadata(KEY, "en");

export default function SuppliersHurghadaPage() {
  return <SeoLandingPage entry={seoEntry(KEY, "en")} locale="en" path="/suppliers/hurghada" />;
}
