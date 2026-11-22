import supplierVisualsJson from "@/data/supplier-visuals.json";

import { HomepageEditorial } from "@/components/marketing/homepage-editorial";
import {
  getRealSupplierProducts,
  getVerifiedSupplierMarks,
} from "@/lib/catalog/real-supplier-catalog";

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
    categories: ["GUEST_AMENITIES"],
    subcategories: ["Guest amenities", "Room replenishment"],
    image: "/category-guest-supplies.png",
    imageAlt: "Guest room amenities arranged on a polished bathroom counter",
  },
  {
    code: "04",
    title: "Engineering & Maintenance",
    shortTitle: "Parts, systems & planned care",
    categories: [],
    subcategories: ["Replacement parts", "Building systems"],
    image: "/category-engineering-ffe.png",
    imageAlt: "Hotel engineering parts, tools and technical drawings on a workbench",
  },
  {
    code: "05",
    title: "Furniture, Fixtures & Outdoor",
    shortTitle: "FF&E, pool & outdoor",
    categories: ["FFE_FURNITURE", "OUTDOOR_POOL"],
    subcategories: ["Hotel FF&E", "Outdoor & pool"],
    image: "/category-furniture-fixtures-v2.jpg",
    imageAlt: "Interior designer reviewing furniture and textiles in a hotel lounge",
  },
  {
    code: "06",
    title: "Hotel Technology",
    shortTitle: "Connected property systems",
    categories: ["IN_ROOM_EQUIPMENT"],
    subcategories: ["In-room equipment", "Property systems"],
    image: "/category-hotel-technology.jpg",
    imageAlt: "Connected guest room technology and smart hotel controls",
  },
  {
    code: "07",
    title: "Hotel Services",
    shortTitle: "Staffing, uniforms & specialist scopes",
    categories: ["STAFF_UNIFORMS"],
    subcategories: ["Staff uniforms", "Specialist services"],
    image: "/catalog/facility-service.jpg",
    imageAlt: "Hospitality specialist reviewing service linens and tableware",
  },
];

function buildOperatingAreas() {
  return operatingAreaDefinitions.map((area) => {
    const categorySet = new Set(area.categories);
    return {
      code: area.code,
      title: area.title,
      shortTitle: area.shortTitle,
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
      featuredProducts={getRealSupplierProducts(32, 2)}
      supplierMarks={getVerifiedSupplierMarks(48)}
    />
  );
}
