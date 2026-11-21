/**
 * Supplier reference registry — the visual, clickable supplier directory.
 *
 * A registry entry is a PUBLIC REFERENCE to a real hospitality supplier or
 * wholesale/marketplace source. It is not a transacting Supplier account, not a
 * price, not stock, and not an HV offer.
 *
 * "VERIFIED" in this registry means exactly one thing: a human reviewer
 * confirmed the business is real and is not spam. It does NOT mean approved for
 * funding, rights-cleared for catalogue publication, price-validated, or an HV
 * endorsement.
 */

export const REGISTRY_CATEGORIES = [
  "FOOD_BEVERAGE_DRY_GOODS",
  "FOOD_BEVERAGE_BEVERAGES",
  "FOOD_BEVERAGE_CHILLED_FROZEN",
  "HOUSEKEEPING_CLEANING_CHEMICALS",
  "HOUSEKEEPING_PAPER_DISPOSABLES",
  "GUEST_AMENITIES",
  "LINEN_TEXTILES",
  "PACKAGING_DISPOSABLES",
  // Durables / operating equipment — the categories that were missing and
  // caused real suppliers to be forced into the wrong buckets.
  "COMMERCIAL_KITCHEN",
  "TABLEWARE_BUFFET",
  "FFE_FURNITURE",
  "STAFF_UNIFORMS",
  "OUTDOOR_POOL",
  "IN_ROOM_EQUIPMENT",
] as const;

export type RegistryCategory = (typeof REGISTRY_CATEGORIES)[number];

export type RegistryVerificationState =
  | "VERIFIED_SUPPLIER"
  | "PENDING_VERIFICATION"
  | "NOT_VERIFIED"
  | "REJECTED_SPAM";

export type RegistryEntry = {
  id: string;
  name: string;
  website: string;
  category: RegistryCategory;
  city: string | null;
  note: string;
  /** How the entry was sourced. Drives the provenance chip. */
  source: "RESEARCH_REGISTER" | "DISCOVERY" | "SUPPLIER_SUBMITTED";
  /** True only when a human reviewer confirmed the business is real and non-spam. */
  verification: RegistryVerificationState;
  /** Reviewer note or reason. Internal-facing copy may surface a short version. */
  verificationNote?: string | null;
  sourceUrl: string;
  observedAt: string;
  /** First-party logo asset under /public. Never a third-party hotlink. */
  logo?: string | null;
  /** Product or frontpage image captured from the supplier's own site. */
  heroImage?: string | null;
  /** URL on the supplier's own site that proves the category claim. */
  categoryEvidence?: string | null;
  /** Machine-checked in the verification pipeline. */
  siteStatus?: "LIVE" | "PARKED" | "BROKEN" | null;
  lastCheckedAt?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
};

export type RegistryCategoryMeta = {
  code: RegistryCategory;
  label: string;
  /** Short line shown under the category heading. */
  blurb: string;
  /** Product families used for the animated visual strip. */
  families: string[];
  /** Local catalog image used as the family visual. */
  image: string;
  /** Consumables rank — lower sorts first. All registry categories are consumables. */
  rank: number;
};

/**
 * Consumables-first taxonomy. These are the categories hotels consume fastest
 * and reorder most — dry goods, beverages, chilled/frozen, cleaning chemicals,
 * paper/disposables, guest amenities, linen, packaging.
 */
export const REGISTRY_CATEGORY_META: Record<RegistryCategory, RegistryCategoryMeta> = {
  FOOD_BEVERAGE_DRY_GOODS: {
    code: "FOOD_BEVERAGE_DRY_GOODS",
    label: "Dry goods & staples",
    blurb: "Rice, flour, sugar, oil, pasta, canned goods, spices and legumes.",
    families: ["Rice", "Flour", "Cooking oil", "Sugar", "Pasta", "Spices"],
    image: "/catalog/category-food-beverage.jpg",
    rank: 1,
  },
  FOOD_BEVERAGE_BEVERAGES: {
    code: "FOOD_BEVERAGE_BEVERAGES",
    label: "Beverages",
    blurb: "Mineral water, juice, soft drinks, coffee, tea and syrups.",
    families: ["Mineral water", "Juice", "Coffee", "Tea", "Soft drinks", "Syrups"],
    image: "/catalog/water.jpg",
    rank: 2,
  },
  FOOD_BEVERAGE_CHILLED_FROZEN: {
    code: "FOOD_BEVERAGE_CHILLED_FROZEN",
    label: "Chilled & frozen",
    blurb: "Meat, poultry, fish, dairy and frozen vegetables.",
    families: ["Poultry", "Beef", "Fish", "Dairy", "Frozen vegetables"],
    image: "/catalog/beef.jpg",
    rank: 3,
  },
  HOUSEKEEPING_CLEANING_CHEMICALS: {
    code: "HOUSEKEEPING_CLEANING_CHEMICALS",
    label: "Cleaning chemicals",
    blurb: "Detergents, disinfectants, sanitisers, floor care and laundry chemicals.",
    families: ["Detergent", "Disinfectant", "Floor care", "Laundry", "Glass cleaner"],
    image: "/catalog/cleaning-supplies.jpg",
    rank: 4,
  },
  HOUSEKEEPING_PAPER_DISPOSABLES: {
    code: "HOUSEKEEPING_PAPER_DISPOSABLES",
    label: "Paper & disposables",
    blurb: "Toilet tissue, jumbo rolls, hand towels, waste bags and janitorial consumables.",
    families: ["Toilet tissue", "Hand towels", "Waste bags", "Jumbo rolls"],
    image: "/catalog/food-storage.jpg",
    rank: 5,
  },
  GUEST_AMENITIES: {
    code: "GUEST_AMENITIES",
    label: "Guest amenities",
    blurb: "Shampoo, soap, dental kits, in-room consumables and dispensers.",
    families: ["Shampoo", "Soap", "Dental kits", "Dispensers", "In-room sets"],
    image: "/catalog/guest-amenities.jpg",
    rank: 6,
  },
  LINEN_TEXTILES: {
    code: "LINEN_TEXTILES",
    label: "Linen & textiles",
    blurb: "Bath towels, bed linen, table linen and hotel textiles.",
    families: ["Bath towels", "Bed linen", "Table linen", "Pool towels"],
    image: "/catalog/bath-towel.jpg",
    rank: 7,
  },
  PACKAGING_DISPOSABLES: {
    code: "PACKAGING_DISPOSABLES",
    label: "Food packaging",
    blurb: "Takeaway containers, cups, foil, cling film and food-service packaging.",
    families: ["Containers", "Cups", "Foil", "Cling film", "Trays"],
    image: "/catalog/food-storage.jpg",
    rank: 8,
  },
  COMMERCIAL_KITCHEN: {
    code: "COMMERCIAL_KITCHEN",
    label: "Commercial kitchens",
    blurb: "Fabricated kitchen equipment, refrigeration, cooking lines and stainless fabrication.",
    families: ["Cooking lines", "Refrigeration", "Stainless steel", "Dishwashers"],
    image: "/catalog/gastronorm-pan.jpg",
    rank: 9,
  },
  TABLEWARE_BUFFET: {
    code: "TABLEWARE_BUFFET",
    label: "Tableware & buffet",
    blurb: "Chinaware, glassware, cutlery, buffet serviceware and tabletop supplies.",
    families: ["Chinaware", "Glassware", "Cutlery", "Buffet ware"],
    image: "/catalog/water-tumbler.jpg",
    rank: 10,
  },
  FFE_FURNITURE: {
    code: "FFE_FURNITURE",
    label: "Furniture, fixtures & equipment",
    blurb: "Hotel furniture, fixtures, operating supplies and fit-out for rooms and public areas.",
    families: ["Guestroom", "Lobby", "Fixtures", "Operating supplies"],
    image: "/catalog/category-furniture.jpg",
    rank: 11,
  },
  STAFF_UNIFORMS: {
    code: "STAFF_UNIFORMS",
    label: "Staff uniforms",
    blurb: "Uniforms and workwear for housekeeping, front office, F&B and engineering.",
    families: ["Housekeeping", "Front office", "Chef wear", "Engineering"],
    image: "/catalog/chef-uniform.jpg",
    rank: 12,
  },
  OUTDOOR_POOL: {
    code: "OUTDOOR_POOL",
    label: "Outdoor & pool",
    blurb: "Outdoor furniture, pool equipment, shading and resort outdoor supplies.",
    families: ["Outdoor furniture", "Shading", "Pool equipment", "Resort supplies"],
    image: "/catalog/outdoor-furniture.jpg",
    rank: 13,
  },
  IN_ROOM_EQUIPMENT: {
    code: "IN_ROOM_EQUIPMENT",
    label: "In-room equipment",
    blurb: "In-room technology, televisions, fixtures and guest-room operating equipment.",
    families: ["Televisions", "Lighting", "Fixtures", "Room technology"],
    image: "/catalog/guest-tv.jpg",
    rank: 14,
  },
};

export const REGISTRY_VERIFICATION_META: Record<
  RegistryVerificationState,
  { label: string; tone: "positive" | "neutral" | "negative"; detail: string }
> = {
  VERIFIED_SUPPLIER: {
    label: "Verified supplier",
    tone: "positive",
    detail: "Reviewed by a human and confirmed to be a real, operating business.",
  },
  PENDING_VERIFICATION: {
    label: "Pending verification",
    tone: "neutral",
    detail: "Reference captured. Human review has not been completed.",
  },
  NOT_VERIFIED: {
    label: "Not verified",
    tone: "neutral",
    detail: "Information is incomplete or inconsistent and could not be confirmed.",
  },
  REJECTED_SPAM: {
    label: "Rejected",
    tone: "negative",
    detail: "Confirmed as spam, duplicate or not a real operating business.",
  },
};

export function isRegistryCategory(value: string): value is RegistryCategory {
  return (REGISTRY_CATEGORIES as readonly string[]).includes(value);
}

export function registryCategoriesSorted(): RegistryCategoryMeta[] {
  return REGISTRY_CATEGORIES.map((code) => REGISTRY_CATEGORY_META[code]).sort(
    (a, b) => a.rank - b.rank,
  );
}

export function registryCategoryMeta(code: string): RegistryCategoryMeta | null {
  return isRegistryCategory(code) ? REGISTRY_CATEGORY_META[code] : null;
}

/** Host shown on the card — derived from the website, never invented. */
export function registryHost(website: string): string | null {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Reject anything that is not a plain https(s) homepage. */
export function isSafeRegistryWebsite(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
