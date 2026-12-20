import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "catalogueFnb";

export const metadata: Metadata = seoPageMetadata(KEY, "ar");

export default function ArabicFoodBeveragePage() {
  return <SeoLandingPage entry={seoEntry(KEY, "ar")} locale="ar" path="/catalogue/food-beverage" />;
}
