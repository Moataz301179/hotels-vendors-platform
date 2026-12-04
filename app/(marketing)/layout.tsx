import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SupplierOnboardingBot } from "@/components/ai-assistant/supplier-onboarding-chatbot";

export const metadata: Metadata = {
  title: "HOTELSVENDORS — Hotel Procurement in Egypt",
  description:
    "Hotel procurement in Egypt: connect a requirement to supplier terms, purchase approval and receiving evidence in a protected organization workspace.",
  keywords: [
    "B2B hospitality procurement Egypt",
    "automated factoring lines Cairo",
    "hotel supply chain management Egypt",
    "ETA e-invoicing compliance",
    "hospitality vendor marketplace",
    " Sharm El-Sheikh hotel suppliers",
    "Hurghada resort procurement",
    "digital invoice Egypt",
    "تجهيزات الفنادق بالجملة",
    "منصة المشتريات الفندقية مصر",
    "الفوترة الإلكترونية هيئة الضرائب",
    "تمويل فندقي مصر",
    "سلسلة التوريد الفندقية",
  ],
  openGraph: {
    title: "HOTELSVENDORS — Hotel Procurement in Egypt",
    description:
      "Connect hotel purchasing with suppliers, compare commercial terms and follow the purchase through delivery.",
    type: "website",
    locale: "en_EG",
    alternateLocale: "ar_EG",
  },
  twitter: {
    card: "summary_large_image",
    title: "HOTELSVENDORS — Hotel Procurement in Egypt",
    description:
      "Evidence-backed procurement signals, savings opportunities and commercial connections across the hospitality network.",
  },
  alternates: {
    canonical: "https://www.hotelsvendors.com",
    // Only languages with a real route may be declared. There is no /ar route,
    // so declaring one would publish a broken hreflang set that Google ignores.
    languages: {
      "en": "/",
    },
  },
};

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
      "publisher": { "@id": "https://www.hotelsvendors.com/#organization" },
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
      "@id": "https://www.hotelsvendors.com/#organization",
  "name": "HOTELSVENDORS",
  "url": "https://hotelsvendors.com",
  "logo": "https://hotelsvendors.com/logo-white.svg",
  "description": "A hospitality business network connecting hotels, suppliers, carriers and external funders, with a Virtual Shadow for evidence-backed commercial opportunities.",
  "address": {
    "@type": "PostalAddress",
    "addressCountry": "EG",
    "addressLocality": "Cairo"
  },
  "areaServed": [
    {
      "@type": "City",
      "name": "Sharm El-Sheikh"
    },
    {
      "@type": "City",
      "name": "Hurghada"
    },
    {
      "@type": "City",
      "name": "Cairo"
    },
    {
      "@type": "City",
      "name": "Alexandria"
    }
  ],
  "sameAs": [
    "https://linkedin.com/company/hotelsvendors",
    "https://twitter.com/hotelsvendors"
  ],
  "knowsAbout": [
    "B2B Hospitality Procurement",
    "Egyptian Tax Authority E-Invoicing",
    "Reverse Factoring",
    "Hotel Supply Chain Management",
    "Coastal Logistics Egypt"
  ]
    }
  ]
};

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The strict CSP only permits inline scripts carrying the per-request nonce
  // set by proxy.ts. Reading it here opts the public shell into dynamic
  // rendering, which is required for the first-paint theme script to run.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <>
      <script
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: `try{var m=localStorage.getItem("hv-theme-mode");if(m!=="light"&&m!=="dark"){m=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",m);document.documentElement.style.colorScheme=m}catch(e){}`,
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <SiteNav />
      <main id="main-content" className="hv-marketing-shell" data-public-chrome>{children}</main>
      <SiteFooter />
      <SupplierOnboardingBot />
    </>
  );
}

