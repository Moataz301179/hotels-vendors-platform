import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { AnaWhatsAppLauncher } from "@/components/marketing/ana-whatsapp-launcher";
import { isEgyptianAnaNumber } from "@/lib/marketing/ana-number";
import { MotionDirector } from "@/components/motion/motion-director";

/**
 * Site-wide defaults only. Canonicals and hreflang sets belong to individual
 * pages: publishing one homepage canonical here was making every public route
 * look like a duplicate of the homepage.
 */
export const metadata: Metadata = {
  title: "HOTELSVENDORS. Hotel procurement in Egypt",
  description:
    "Hotel procurement in Egypt: connect a requirement to supplier terms, purchase approval and receiving evidence in a protected organisation workspace.",
  keywords: [
    "B2B hospitality procurement Egypt",
    "automated factoring lines Cairo",
    "hotel supply chain management Egypt",
    "ETA e-invoicing compliance",
    "hospitality vendor marketplace",
    "Sharm El-Sheikh hotel suppliers",
    "Hurghada resort procurement",
    "digital invoice Egypt",
    "تجهيزات الفنادق بالجملة",
    "منصة المشتريات الفندقية مصر",
    "الفوترة الإلكترونية هيئة الضرائب",
    "تمويل فندقي مصر",
    "سلسلة التوريد الفندقية",
  ],
  openGraph: {
    title: "HOTELSVENDORS. Hotel procurement in Egypt",
    description:
      "Connect hotel purchasing with suppliers, compare commercial terms and follow the purchase through delivery.",
    type: "website",
    locale: "en_EG",
  },
  twitter: {
    card: "summary_large_image",
    title: "HOTELSVENDORS. Hotel procurement in Egypt",
    description:
      "Evidence-backed procurement signals, savings opportunities and commercial connections across the hospitality network.",
  },
};

const ORGANIZATION_ID = "https://www.hotelsvendors.com/#organization";

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://www.hotelsvendors.com/#website",
      "url": "https://www.hotelsvendors.com",
      "name": "HOTELSVENDORS",
      "description":
        "Hospitality procurement network connecting hotels, suppliers, carriers and external funders.",
      "inLanguage": "en",
      "publisher": { "@id": ORGANIZATION_ID },
    },
    {
      "@type": "SearchAction",
      "@id": "https://www.hotelsvendors.com/#searchaction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate":
          "https://www.hotelsvendors.com/suppliers/registry?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      "name": "HOTELSVENDORS",
      "legalName": "Hotels Vendors",
      "taxID": "704226146",
      "identifier": {
        "@type": "PropertyValue",
        "name": "Unified Commercial Registry Number",
        "value": "105300900196948",
      },
      "url": "https://www.hotelsvendors.com",
      "logo": "https://www.hotelsvendors.com/logo-white.svg",
      "description":
        "A hospitality business network connecting hotels, suppliers, carriers and external funders, with a Virtual Shadow for evidence-backed commercial opportunities.",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "EG",
        "addressLocality": "Cairo",
      },
      "areaServed": [
        { "@type": "City", "name": "Sharm El-Sheikh" },
        { "@type": "City", "name": "Hurghada" },
        { "@type": "City", "name": "Cairo" },
        { "@type": "City", "name": "Alexandria" },
      ],
      "sameAs": [
        "https://linkedin.com/company/hotelsvendors",
        "https://twitter.com/hotelsvendors",
      ],
      "knowsAbout": [
        "B2B Hospitality Procurement",
        "Egyptian Tax Authority E-Invoicing",
        "Reverse Factoring",
        "Hotel Supply Chain Management",
        "Coastal Logistics Egypt",
      ],
    },
    {
      "@type": "LocalBusiness",
      "@id": "https://www.hotelsvendors.com/#localbusiness",
      "parentOrganization": { "@id": ORGANIZATION_ID },
      "name": "HOTELSVENDORS",
      "url": "https://www.hotelsvendors.com",
      "image": "https://www.hotelsvendors.com/hero-clean-960.webp",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "EG",
        "addressLocality": "Cairo",
      },
      "areaServed": [
        { "@type": "City", "name": "Cairo" },
        { "@type": "City", "name": "Hurghada" },
        { "@type": "City", "name": "Sharm El-Sheikh" },
        { "@type": "City", "name": "Alexandria" },
      ],
    },
  ],
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <MotionDirector />
      <SiteNav />
      <main id="main-content" className="hv-marketing-shell" data-public-chrome data-route-root>{children}</main>
      <SiteFooter />
      {isEgyptianAnaNumber(process.env.ANA_WHATSAPP_NUMBER) ? <AnaWhatsAppLauncher /> : null}
    </ThemeProvider>
  );
}
