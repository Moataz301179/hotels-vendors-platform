import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/translations";

export const SITE_URL = "https://www.hotelsvendors.com";

/** Absolute canonical URL for a public path. */
export function canonicalUrl(path: string): string {
  return `${SITE_URL}${path === "/" ? "" : path}`;
}

/** Path of the crawlable locale variant. Arabic uses a real URL prefix. */
export function localePath(path: string, locale: Locale): string {
  if (locale === "en") return path;
  return `/ar${path === "/" ? "" : path}`;
}

/**
 * Hreflang set for a page. Every entry is self-referencing and reciprocates:
 * the English page declares the Arabic URL and the Arabic page declares the
 * English URL, with the English version as the x-default fallback.
 *
 * `localized` must be true only when a genuine, fully translated /ar route
 * exists. Declaring a locale without a crawlable target gets the pair ignored.
 */
export function languageAlternates(path: string, locale: Locale = "en", localized = false) {
  const en = canonicalUrl(localePath(path, "en"));
  const ar = canonicalUrl(localePath(path, "ar"));
  return {
    canonical: canonicalUrl(localePath(path, locale)),
    languages: localized
      ? { en, ar, "x-default": en }
      : { en, "x-default": en },
  };
}

type PublicPageOptions = {
  locale?: Locale;
  localized?: boolean;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  noindex?: boolean;
};

/**
 * Shared metadata for public pages. Existing three-argument callers are
 * unchanged; new pages may opt into a real Arabic alternate with `localized`.
 */
export function publicPageMetadata(
  title: string,
  description: string,
  path: string,
  options: PublicPageOptions = {},
): Metadata {
  const locale = options.locale ?? "en";
  const thisUrl = canonicalUrl(localePath(path, locale));
  const image = options.image ?? "/hero-clean-960.webp";
  const imageAlt = options.imageAlt ?? "Hotel procurement network in Egypt";
  const ogImages = [{ url: canonicalUrl(image), width: 1200, height: 900, alt: imageAlt }];

  return {
    title,
    description,
    alternates: languageAlternates(path, locale, options.localized),
    openGraph: {
      title,
      description,
      url: thisUrl,
      siteName: "HotelsVendors",
      type: options.type ?? "website",
      locale: locale === "ar" ? "ar_EG" : "en_EG",
      alternateLocale: options.localized ? (locale === "ar" ? "en_EG" : "ar_EG") : undefined,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImages.map((entry) => entry.url),
    },
    other: locale === "ar" ? { "content-language": "ar" } : undefined,
    robots: options.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}
