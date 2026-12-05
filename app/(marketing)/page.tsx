import type { Metadata } from "next";
import supplierVisualsJson from "@/data/supplier-visuals.json";

import { getListedSupplierPhotos } from "@/lib/registry/listed-supplier-photos";
import { HomepageEditorial } from "@/components/marketing/homepage-editorial";
import {
  getPublicCatalogueTotals,
  getRealSupplierProductsByIds,
} from "@/lib/catalog/real-supplier-catalog";
import { getHomepageCuratedSupplierMarks } from "@/lib/registry/registry-supplier-logos";


/**
 * The homepage inherits the marketing layout's metadata, but that layout
 * declares no openGraph image, so a shared link to the front door showed no
 * picture. The image is declared here rather than in the layout so it cannot
 * become a blanket fallback that gives every page the same picture.
 */
export const metadata: Metadata = {
  openGraph: {
    title: "HOTELSVENDORS — Hotel Procurement in Egypt",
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
    title: "Restaurants & Bars",
    shortTitle: "Food, beverage & kitchen",
    group: "Restaurants & bars",
    categories: [
      "FOOD_BEVERAGE_CHILLED_FROZEN",
      "FOOD_BEVERAGE_BEVERAGES",
      "COMMERCIAL_KITCHEN",
      "FOOD_BEVERAGE_DRY_GOODS",
      "PACKAGING_DISPOSABLES",
      "TABLEWARE_BUFFET",
    ],
    subcategories: ["Chilled & frozen", "Beverages", "Commercial kitchen", "Dry goods"],
    image: "/category-food-beverage-v2.jpg",
    imageAlt: "Chef preparing fresh produce in a professional hotel kitchen",
  },
  {
    code: "02",
    title: "Housekeeping & Laundry",
    shortTitle: "Linen, cleaning & textile care",
    group: "Housekeeping & laundry",
    categories: [
      "LINEN_TEXTILES",
      "HOUSEKEEPING_CLEANING_CHEMICALS",
      "HOUSEKEEPING_PAPER_DISPOSABLES",
    ],
    subcategories: ["Linen & textiles", "Cleaning chemicals", "Paper & disposables"],
    image: "/category-housekeeping.png",
    imageAlt: "Hotel housekeeping linens, cleaning supplies and service cart",
  },
  {
    code: "03",
    title: "Guest Rooms & Amenities",
    shortTitle: "In-room supply & replenishment",
    group: "Guest rooms & amenities",
    categories: ["GUEST_AMENITIES", "IN_ROOM_EQUIPMENT"],
    subcategories: ["Guest amenities", "Room replenishment"],
    image: "/category-guest-supplies.webp",
    imageAlt: "Guest room amenities arranged on a polished bathroom counter",
  },
  {
    code: "04",
    title: "Engineering & Maintenance",
    shortTitle: "Parts, systems & planned care",
    group: "Engineering & maintenance",
    categories: [],
    subcategories: ["Replacement parts", "Building systems"],
    image: "/category-engineering-ffe.webp",
    imageAlt: "Hotel engineering parts, tools and technical drawings on a workbench",
  },
  {
    code: "05",
    title: "Furniture, Fixtures & Outdoor",
    shortTitle: "FF&E, pool & outdoor",
    group: "Furniture, fixtures & outdoor",
    categories: ["FFE_FURNITURE", "OUTDOOR_POOL"],
    subcategories: ["Hotel FF&E", "Outdoor & pool"],
    image: "/category-furniture-fixtures-v2.jpg",
    imageAlt: "Interior designer reviewing furniture and textiles in a hotel lounge",
  },
  {
    code: "06",
    title: "Hotel Services",
    shortTitle: "Staffing & specialist scopes",
    group: "Hotel services",
    categories: [],
    subcategories: ["Staffing", "Specialist services"],
    image: "/catalog/facility-service.jpg",
    imageAlt: "Hospitality specialist reviewing service linens and tableware",
  },
  {
    code: "07",
    title: "Safety & Compliance",
    shortTitle: "Fire, first aid & inspection",
    group: "Safety & compliance",
    categories: [],
    subcategories: ["Fire safety", "First aid"],
    image: "/catalog/safety.jpg",
    imageAlt: "Hotel fire safety and first-aid equipment",
  },
  {
    code: "08",
    title: "Hotel Technology",
    shortTitle: "Connected property systems",
    group: "Hotel technology",
    categories: ["ICT_AV", "AV_SYSTEMS", "ICT_NETWORKS"],
    subcategories: ["In-room equipment", "Property systems"],
    image: "/category-hotel-technology.webp",
    imageAlt: "Connected guest room technology and smart hotel controls",
  },
  {
    code: "09",
    title: "Uniforms & Workwear",
    shortTitle: "Staff clothing & protective wear",
    group: "Uniforms & workwear",
    categories: ["STAFF_UNIFORMS"],
    subcategories: ["Staff uniforms", "Workwear"],
    image: "/catalog/uniforms.jpg",
    imageAlt: "Hotel staff uniforms and workwear",
  },
];

// Stable, balanced homepage preview. Only existing curated product IDs are
// used; supplier records, ordering rules and registry ranking stay untouched.
const HOMEPAGE_PREVIEW_PRODUCT_IDS = [
  "34167b5886de2bd5fd18f78218cf56b1", // Housekeeping — rinse aid & dryer
  "181fcbcc9e9556eb99d075ba1256a2b5", // Housekeeping — tissues / paper disposables
  "032e7675a7395845334e6ab377a8fc76", // Linen — premium bathrobe
  "9b062488ecac2fa415fd8aab222250ee", // Beverages — classic tea
  "f9b1878bff8a564424a91e54b846eb9c", // Commercial kitchen — two-door refrigerator
  "60ecb7e3abe1861521525200ebc236cd", // Packaging — 700 ml PP cup
  "cbdaa25be32abf4508871fbfa89e6d83", // Tableware — porcelain plate
  "3dd978fc421db5484e47170fb56b9b13", // FF&E — dining table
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

export default function MarketingPage() {
  return (
    <HomepageEditorial
      supplierCount={supplierVisuals.supplierCount}
      operatingAreas={buildOperatingAreas()}
      featuredProducts={getRealSupplierProductsByIds(HOMEPAGE_PREVIEW_PRODUCT_IDS)}
      supplierMarks={getHomepageCuratedSupplierMarks()}
      listedSuppliers={getListedSupplierPhotos()}
      catalogueTotals={{ ...getPublicCatalogueTotals(), registrySupplierCount: supplierVisuals.supplierCount }}
    />
  );
}
