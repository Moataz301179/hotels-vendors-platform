import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { canonicalUrl, localePath, publicPageMetadata } from "@/lib/seo";
import { isPrivateCrawlPath } from "@/lib/seo/crawl-policy";
import {
  SEO_PAGES,
  SEO_PAGE_KEYS,
  seoEntry,
  seoPageMetadata,
  type SeoEntry,
  type SeoPageKey,
} from "@/lib/seo/seo-pages";

type RobotRule = {
  userAgent: string;
  allow?: string | string[];
  disallow?: string | string[];
};

const REQUIRED_PATHS = [
  "/catalogue",
  "/company",
  "/products",
  "/suppliers/egypt",
  "/suppliers/cairo",
  "/suppliers/hurghada",
  "/suppliers/sharm-el-sheikh",
  "/catalogue/hotel-linen",
  "/catalogue/food-beverage",
] as const;

function visibleText(entry: SeoEntry) {
  return [
    entry.h1,
    entry.lead,
    ...entry.sections.flatMap((section) => [
      section.heading,
      ...section.paragraphs,
      ...(section.bullets ?? []),
    ]),
    entry.referencesTitle,
    ...entry.references,
    ...entry.faqs.flatMap((faq) => [faq.question, faq.answer]),
  ].join(" ");
}

function wordCount(entry: SeoEntry) {
  return visibleText(entry).split(/\s+/).filter(Boolean).length;
}

describe("public SEO contract", () => {
  it("allows public supplier pages while keeping private workspaces disallowed", () => {
    const rules = robots().rules as RobotRule[];
    const wildcard = rules.find((rule) => rule.userAgent === "*");
    expect(wildcard).toBeDefined();

    const disallow = wildcard?.disallow ?? [];
    expect(disallow).toContain("/dashboard");
    expect(disallow).toContain("/admin");
    expect(disallow).toContain("/login");
    expect(disallow).toContain("/account");
    expect(disallow).toContain("/suppliers$");
    expect(disallow).toContain("/suppliers/stock");
    expect(disallow).toContain("/suppliers/fee-invoices");
    expect(disallow).not.toContain("/suppliers/");
    expect(disallow).not.toContain("/security");

    expect(isPrivateCrawlPath("/suppliers")).toBe(true);
    expect(isPrivateCrawlPath("/suppliers/stock")).toBe(true);
    expect(isPrivateCrawlPath("/suppliers/registry")).toBe(false);
    expect(isPrivateCrawlPath("/suppliers/cairo")).toBe(false);
    expect(isPrivateCrawlPath("/security/settings")).toBe(true);
    expect(isPrivateCrawlPath("/security-overview")).toBe(false);
  });

  it("lists each new public page once per locale with reciprocal alternates", () => {
    const entries = sitemap();
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

    for (const path of REQUIRED_PATHS) {
      const enUrl = canonicalUrl(path);
      const arUrl = canonicalUrl(localePath(path, "ar"));
      expect(byUrl.has(enUrl), `missing sitemap URL ${enUrl}`).toBe(true);
      expect(byUrl.has(arUrl), `missing sitemap URL ${arUrl}`).toBe(true);

      for (const url of [enUrl, arUrl]) {
        const languages = byUrl.get(url)?.alternates?.languages as
          | Record<string, string>
          | undefined;
        expect(languages?.en).toBe(enUrl);
        expect(languages?.ar).toBe(arUrl);
        expect(languages?.["x-default"]).toBe(enUrl);
      }
    }
  });

  it("publishes self-canonicals and non-duplicated titles for the required pages", () => {
    const catalogue = seoPageMetadata("catalogue", "en");
    expect(catalogue.alternates?.canonical).toBe(
      "https://www.hotelsvendors.com/catalogue",
    );
    expect(catalogue.title).toEqual({
      absolute: "Hotel Supplies Catalogue Egypt | HotelsVendors",
    });

    const hovin = publicPageMetadata(
      "HOVIN App | Hotel Procurement App for Hotels & Suppliers",
      "HOVIN by HotelsVendors.",
      "/hovin",
    );
    expect(hovin.alternates?.canonical).toBe("https://www.hotelsvendors.com/hovin");
  });

  it.each(SEO_PAGE_KEYS)("%s has 300+ words, an H1, references and FAQs in both locales", (key: SeoPageKey) => {
    const page = SEO_PAGES[key];
    expect(page.en.title).not.toBe(page.ar.title);
    expect(page.en.h1).toBeTruthy();
    expect(page.ar.h1).toBeTruthy();
    expect(wordCount(page.en)).toBeGreaterThanOrEqual(300);
    expect(wordCount(page.ar)).toBeGreaterThanOrEqual(300);
    expect(page.en.references.length).toBeGreaterThan(0);
    expect(page.ar.references.length).toBeGreaterThan(0);
    expect(page.en.faqs.length).toBeGreaterThan(0);
    expect(page.ar.faqs.length).toBeGreaterThan(0);
    expect(seoEntry(key, "ar").h1).toBe(page.ar.h1);
  });
});
