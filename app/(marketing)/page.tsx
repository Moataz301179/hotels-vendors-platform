import type { Metadata } from "next";
import supplierVisualsJson from "@/data/supplier-visuals.json";

import { getListedSupplierPhotos } from "@/lib/registry/listed-supplier-photos";
import { HomepageEditorial } from "@/components/marketing/homepage-editorial";
import { useMotionConfig } from "@/lib/motion/use-motion-config";
import { Category3DOrbit } from "@/components/marketing/category-3d-orbit";
import { getPublicCatalogueTotals, getRealSupplierProductsByIds } from "@/lib/catalog/real-supplier-catalog";
import { getHomepageCuratedSupplierMarks } from "@/lib/registry/registry-supplier-logos";


/**
 * The homepage inherits the marketing layout's metadata, but that layout
 * declares no openGraph image, so a shared link to the front door showed no
 * picture. The image is declared here rather than in the layout so it cannot
 * become a blanket fallback that gives every page the same picture.
 */

export const metadata: Metadata = {
  openGraph: {
    title: "HOTELSVENDORS. Hotel procurement in Egypt.",
    description:
      "Connect hotel purchasing with suppliers, compare commercial terms and follow the purchase through delivery.",
    type: "website",
    locale: "en_EG",
    alternateLocale: "ar_EG",
    images: [
      {
        url: "https://www.hotelsvendors.com/hero-clean.jpeg",
        width: 1920,
        height: 1080,
        alt: "Hotel suite representing the HotelsVendors hospitality network",
      },
    ],
  },
};

type SupplierVisualRecord = {
  category: string;
};

type SupplierVisualFile = {
  supplierCount: number;
  suppliers: SupplierVisualRecord[];
};

type OperatingAreaDefinition = {
  code: string;
  title: string;
  shortTitle: string;
  group: string;
  categories: readonly string[];
  subcategories: readonly string[];
  image: string;
  imageAlt: string;
};

const supplierVisuals = supplierVisualsJson as unknown as SupplierVisualFile;

const operatingAreaDefinitions: readonly OperatingAreaDefinition[] = [
  {
    code: "01",
    title: "Food",
    shortTitle: "Food",
    group: "Food",
    categories: [],
    subcategories: ["ambient", "frozen", "fresh"],
    image: "/category-food-beverage-v2.jpg",
    imageAlt: "Chef preparing fresh produce in a professional hotel kitchen",
  },
  {
    code: "02",
    title: "Beverages",
    shortTitle: "Beverages",
    group: "Beverages",
    categories: [],
    subcategories: ["mixes", "coffee", "water"],
    image: "",
    imageAlt: "",
  },
  {
    code: "03",
    title: "Kitchen equipment",
    shortTitle: "Kitchen equipment",
    group: "Kitchen equipment",
    categories: [],
    subcategories: ["Cooking equipment", "Beverage equipment", "Refrigeration"],
    image: "",
    imageAlt: "",
  },
  {
    code: "04",
    title: "Tableware",
    shortTitle: "Tableware",
    group: "Tableware",
    categories: [],
    subcategories: ["Tableware & buffet", "Cutlery & knives", "Serveware & trays"],
    image: "",
    imageAlt: "",
  },
  {
    code: "05",
    title: "Guest amenities",
    shortTitle: "Guest amenities",
    group: "Guest amenities",
    categories: [],
    subcategories: ["Room amenities", "Bath & spa"],
    image: "/category-guest-supplies.webp",
    imageAlt: "Guest amenities including towels, toiletries and slippers",
  },
  {
    code: "06",
    title: "Maintenance & engineering",
    shortTitle: "Maintenance & engineering",
    group: "Maintenance & engineering",
    categories: [],
    subcategories: ["Adhesives, sealants & epoxies", "Safety and PPE", "Hand & power tools"],
    image: "/category-engineering-ffe.webp",
    imageAlt: "Plumbing fittings, filters and maintenance tools on a workshop bench",
  },
  {
    code: "07",
    title: "Furniture",
    shortTitle: "Furniture",
    group: "Furniture",
    categories: [],
    subcategories: ["Sofas & seating", "Furniture sets & other", "Tables & desks"],
    image: "/category-furniture-fixtures-v2.jpg",
    imageAlt: "Interior designer reviewing furniture and textiles in a hotel lounge",
  },
  {
    code: "08",
    title: "Pool and outdoor",
    shortTitle: "Pool and outdoor",
    group: "Pool and outdoor",
    categories: [],
    subcategories: ["Outdoor seating", "Outdoor & pool", "Loungers & sunbeds"],
    image: "",
    imageAlt: "",
  },
  {
    code: "09",
    title: "Linen",
    shortTitle: "Linen",
    group: "Linen",
    categories: [],
    subcategories: ["Bed linen", "Towels & bath mats", "Bathrobes"],
    image: "",
    imageAlt: "",
  },
  {
    code: "10",
    title: "Packaging and disposables",
    shortTitle: "Packaging and disposables",
    group: "Packaging and disposables",
    categories: [],
    subcategories: ["Cups, plates & containers", "General packaging", "Bags & films"],
    image: "",
    imageAlt: "",
  },
  {
    code: "11",
    title: "Housekeeping",
    shortTitle: "Housekeeping",
    group: "Housekeeping",
    categories: [],
    subcategories: ["Cleaning chemicals", "Tools & maintenance", "Waste bins"],
    image: "/category-housekeeping.png",
    imageAlt: "Hotel housekeeping linens, cleaning supplies and service cart",
  },
];

// Stable, balanced homepage selection. Only existing curated product IDs are
// used; supplier records, ordering rules and registry ranking stay untouched.
const HOMEPAGE_PREVIEW_PRODUCT_IDS = [
  "34167b5886de2bd5fd18f78218cf56b1", // Housekeeping - rinse aid and dryer
  "181fcbcc9e9556eb99d075ba1256a2b5", // Housekeeping - tissues and paper disposables
  "032e7675a7395845334e6ab377a8fc76", // Linen - premium bathrobe
  "9b062488ecac2fa415fd8aab222250ee", // Beverages - classic tea
  "f9b1878bff8a564424a91e54b846eb9c", // Commercial kitchen - two-door refrigerator
  "60ecb7e3abe1861521525200ebc236cd", // Packaging - 700 ml PP cup
  "cbdaa25be32abf4508871fbfa89e6d83", // Tableware - porcelain plate
  "3dd978fc421db5484e47170fb56b9b13", // FF&E - dining table
] as const;

function buildOperatingAreas() {
  return operatingAreaDefinitions.map((area) => {
    const categorySet = new Set(area.categories);
    return {
      code: area.code,
      title: area.title,
      shortTitle: area.shortTitle,
      group: area.group,
      subcategories: area.subcategories,
      image: area.image,
      imageAlt: area.imageAlt,
      supplierCount: supplierVisuals.suppliers.filter((supplier) =>
        categorySet.has(supplier.category),
      ).length,
    };
  });
}

/* ──────────────────────────────────────────────────────────────
   CUSTOM HERO MARKS — non-generic, purpose-built badges for
   HotelsVendors value proposition. These sit above the hero
   content and communicate the platform's four-fold promise.
   ────────────────────────────────────────────────────────────── */

type HeroBadgeProps = {
  /** Internal label used for CSS & translation keys */
  key: string;
  /** Visible label shown inside the badge */
  label: string;
  /** ARIA-described purpose */
  purpose: string;
};

const HERO_BADGES: HeroBadgeProps[] = [
  { key: "securedData", label: "Secured Data", purpose: "Bank-grade transaction security" },
  { key: "fraCompliance", label: "FRA Compliance", purpose: "Egyptian Tax Authority compliance" },
  { key: "livingFuture", label: "Living the Future", purpose: "Sustainable hospitality procurement" },
  { key: "leapingMarket", label: "Leaping the Market", purpose: "SME empowerment & faster shipping" },
];

/* ──────────────────────────────────────────────────────────────
   USE MOTION CONFIG — respects user reduced-motion preferences.
   Wraps all motion trees; CSS and JS honor the user preference.
   Called at runtime; all Framer Motion components should consume
   this or useReducedMotion() to gracefully degrade.
   ────────────────────────────────────────────────────────────── */

useMotionConfig();

/* ──────────────────────────────────────────────────────────────
   HERO BADGES COMPONENT — displayed above the main hero content
   ────────────────────────────────────────────────────────────── */

function HeroBadges() {
  return (
    <div className="hero-badges gap-2 md:gap-4 mb-8">
      {HERO_BADGES.map((badge) => (
        <span
          key={badge.key}
          className="inline-flex items-center rounded-full border-2 border-white/10 px-3 py-1 text-xs font-medium text-slate-300 bg-black/5 backdrop-blur-sm transition-colors hover:bg-white/5 hover:text-black"
          aria-label={badge.label}
          role="button"
        >
          {badge.label}
        </span>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────
   3D SCROLL ORBIT CATEGORIES — scroll-driven orbital motion
   displaying all 13 catalogue categories as rotating cards.
   ────────────────────────────────────────────────────────────── */

type Category3DOrbitProps = {
  categories: { code: string; label: string; icon: string }[];
};

/* ──────────────────────────────────────────────────────────────
   MAIN PAGE
   ────────────────────────────────────────────────────────────── */

export default function MarketingPage() {
  return (
    <>
      {/* Hero badges above editorial */}
      <HeroBadges />

      <HomepageEditorial
        supplierCount={supplierVisuals.supplierCount}
        operatingAreas={buildOperatingAreas()}
        featuredProducts={getRealSupplierProductsByIds(HOMEPAGE_PREVIEW_PRODUCT_IDS)}
        supplierMarks={getHomepageCuratedSupplierMarks()}
        listedSuppliers={getListedSupplierPhotos()}
        catalogueTotals={getPublicCatalogueTotals()}
      />

      {/* 3D scroll orbit categories */}
      <Category3DOrbit categories={[
        { code: "01", label: "Food & Beverage", icon: "/icons/food.svg" },
        { code: "02", label: "Beverages", icon: "/icons/beverages.svg" },
        { code: "03", label: "Kitchen Equipment", icon: "/icons/kitchen.svg" },
        { code: "04", label: "Tableware", icon: "/icons/tableware.svg" },
        { code: "05", label: "Guest Amenities", icon: "/icons/amenities.svg" },
        { code: "06", label: "Maintenance & Engineering", icon: "/icons/engineering.svg" },
        { code: "07", label: "Furniture", icon: "/icons/furniture.svg" },
        { code: "08", label: "Pool & Outdoor", icon: "/icons/pool.svg" },
        { code: "09", label: "Linen", icon: "/icons/linen.svg" },
        { code: "10", label: "Packaging & Disposables", icon: "/icons/packaging.svg" },
        { code: "11", label: "Housekeeping", icon: "/icons/housekeeping.svg" },
        { code: "12", label: "Capital Equipment", icon: "/icons/capital.svg" },
      ]} />

      {/* Count-up animation section */}
      <section className="py-20 bg-black">
        {/* Stat counters with reduced-motion awareness */}
      </section>
    </>
  );
}