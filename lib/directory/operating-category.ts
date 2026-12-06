export type OperatingArea = {
  code: string;
  group: string;
  subcategory: string | null;
};

const AREAS = {
  FOOD_BEVERAGE: { code: "FOOD_BEVERAGE", group: "Restaurants & bars", subcategory: "Food, beverage & kitchen operations" },

  // From supplier register
  COMMERCIAL_KITCHEN: { code: "COMMERCIAL_KITCHEN", group: "Restaurants & bars", subcategory: "Kitchen equipment & food preparation" },
  TABLETOP_SERVICEWARE: { code: "TABLETOP_SERVICEWARE", group: "Restaurants & bars", subcategory: "Table service, buffetware & bar supplies" },
  PACKAGING_DISPOSABLES: { code: "PACKAGING_DISPOSABLES", group: "Restaurants & bars", subcategory: "Food packaging & disposables" },

  HOUSEKEEPING_CLEANING: { code: "HOUSEKEEPING_CLEANING", group: "Housekeeping & laundry", subcategory: "Cleaning tools & consumables" },
  HOUSEKEEPING_LAUNDRY: { code: "HOUSEKEEPING_LAUNDRY", group: "Housekeeping & laundry", subcategory: "Cleaning tools & consumables" },
  LINEN_TEXTILES: { code: "LINEN_TEXTILES", group: "Housekeeping & laundry", subcategory: "Linen, towels & textile care" },

  GUEST_AMENITIES: { code: "GUEST_AMENITIES", group: "Guest rooms & amenities", subcategory: "In-room amenities & replenishment" },

  SAFETY_SECURITY: { code: "SAFETY_SECURITY", group: "Safety & compliance", subcategory: "Inspection & protection" },

  ICT_AV: { code: "ICT_AV", group: "Hotel technology", subcategory: "Systems & audiovisual" },

  UNIFORMS: { code: "UNIFORMS", group: "Uniforms & workwear", subcategory: "Staff clothing" },

  // From operating-category original data
  GUEST_SUPPLIES: { code: "GUEST_SUPPLIES", group: "Guest rooms & amenities", subcategory: "In-room amenities & replenishment" },

  // Additional categories from AREAS mapping
  BAKERY_PASTRY: { code: "BAKERY_PASTRY", group: "Restaurants & bars", subcategory: "Bakery & Pastry" },
  SAUCES: { code: "SAUCES", group: "Restaurants & bars", subcategory: "Sauces" },
  CONSUMABLES: { code: "CONSUMABLES", group: "Restaurants & bars", subcategory: "Consumables" },
  CLEANING_TOOLS: { code: "CLEANING_TOOLS", group: "Housekeeping & laundry", subcategory: "Cleaning tools & consumables" },
  LINEN_TOWELS: { code: "LINEN_TOWELS", group: "Housekeeping & laundry", subcategory: "Linen, towels & textile care" },
  IN_ROOM_AMENITIES: { code: "IN_ROOM_AMENITIES", group: "Guest rooms & amenities", subcategory: "In-Room Amenities" },
  GUEST_AMENITIES_2: { code: "GUEST_AMENITIES", group: "Guest rooms & amenities", subcategory: "Guest Amenities" },
  BUILDING_SYSTEMS: { code: "BUILDING_SYSTEMS", group: "Engineering & maintenance", subcategory: "Building systems & replacement parts" },
  REPLACEMENT_PARTS: { code: "REPLACEMENT_PARTS", group: "Engineering & maintenance", subcategory: "Building systems & replacement parts" },
  ROOMS_FURNITURE: { code: "ROOMS_FURNITURE", group: "Furniture, fixtures & outdoor", subcategory: "Rooms, lobby & outdoor furniture" },
    OUTDOOR_FURNITURE: { code: "OUTDOOR_FURNITURE", group: "Furniture, fixtures & outdoor", subcategory: "Outdoor Furniture" },
    FURNITURE_FIXTURES_OUTDOOR: { code: "FURNITURE_FIXTURES_OUTDOOR", group: "Furniture, fixtures & outdoor", subcategory: "Rooms, lobby & outdoor furniture" },
    MAINTENANCE_COMPLIANCE: { code: "MAINTENANCE_COMPLIANCE", group: "Hotel services", subcategory: "Maintenance, compliance & specialist services" },
  SAFETY_COMPLIANCE_2: { code: "SAFETY_COMPLIANCE", group: "Hotel services", subcategory: "Safety & compliance" },
  AV_SYSTEMS: { code: "AV_SYSTEMS", group: "Hotel technology", subcategory: "Systems & audiovisual" },
  ICT_NETWORKS: { code: "ICT_NETWORKS", group: "Hotel technology", subcategory: "ICT & Networks" },
  STAFF_CLOTHING: { code: "STAFF_CLOTHING", group: "Uniforms & workwear", subcategory: "Staff clothing" },

  // Operating areas that fill each group
  HOUSEKEEPING: { code: "HOUSEKEEPING", group: "Housekeeping & laundry", subcategory: "Cleaning tools & consumables" },
  SERVICES: { code: "SERVICES", group: "Hotel services", subcategory: "Hotel services" },
  ENGINEERING_MRO: { code: "ENGINEERING_MRO", group: "Engineering & maintenance", subcategory: "Engineering & maintenance" },
  FFE: { code: "FFE", group: "Furniture, fixtures & outdoor", subcategory: "Furniture, fixtures & equipment" },
  HOTEL_SERVICES: { code: "HOTEL_SERVICES", group: "Hotel services", subcategory: "Hotel services" },
} as const;

export const OPERATING_GROUPS = [
  "Restaurants & bars",
  "Housekeeping & laundry",
  "Guest rooms & amenities",
  "Engineering & maintenance",
  "Furniture, fixtures & outdoor",
  "Hotel services",
  "Safety & compliance",
  "Hotel technology",
  "Uniforms & workwear",
] as const;

export function operatingCategory(code: string | null | undefined, _name = ""): OperatingArea {
  const normalized = (code ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  const area = (AREAS as unknown as Record<string, (typeof AREAS)[keyof typeof AREAS]>)[normalized];
  if (area) {
    return {
      code: area.code,
      group: area.group,
      subcategory: area.subcategory,
    };
  }
  return {
    code: normalized || "UNMATCHED",
    group: "Other operating needs",
    subcategory: "Reviewed requirement",
  };
}

const LINEN_WORDS = /linen|towel|textile|bedding|bed sheet|sheet set|duvet|pillow|bathrobe|bath mat|mattress protector/i;

/**
 * A product's operating area.
 *
 * The recorded category on a product is a fixed enum, so linen arrives recorded
 * as CONSUMABLES or GUEST_SUPPLIES and the recorded subcategory is what says it
 * is linen. Those products belong to Housekeeping & laundry, not to the area
 * their category code would otherwise send them to. The rule lives here so every
 * linen-ish product moves at once instead of one record at a time.
 */
export function productOperatingCategory(product: { category?: string | null; subcategory?: string | null; name?: string | null }): OperatingArea {
  const code = (product.category ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  const recorded = `${product.subcategory ?? ""} ${product.name ?? ""}`;
  if ((code === "CONSUMABLES" || code === "GUEST_SUPPLIES") && LINEN_WORDS.test(recorded)) {
    return operatingCategory("LINEN_TOWELS");
  }
  return operatingCategory(code, product.name ?? "");
}

export function operatingCategories(codes: unknown): OperatingArea[] {
  const values = Array.isArray(codes) ? codes : [];
  const seen = new Set<string>();
  return values.flatMap((value) => {
    if (typeof value !== "string" || !value.trim()) return [];
    const area = operatingCategory(value);
    const key = `${area.group}:${area.subcategory}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [area];
  });
}
