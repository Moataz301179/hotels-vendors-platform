import type { Metadata } from "next";
import { SeoLandingPage } from "@/components/marketing/seo/seo-landing-page";
import { seoEntry, seoPageMetadata, type SeoPageKey } from "@/lib/seo/seo-pages";

const KEY: SeoPageKey = "catalogueLinen";

export const metadata: Metadata = seoPageMetadata(KEY, "ar");

export default function ArabicHotelLinenPage() {
  return <SeoLandingPage entry={seoEntry(KEY, "ar")} locale="ar" path="/catalogue/hotel-linen" />;
}
