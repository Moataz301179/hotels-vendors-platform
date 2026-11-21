import type { RegistryEntry } from "@/lib/registry/supplier-registry";

/**
 * Confirmed public-page references.
 *
 * Sourced from `data/staging/egypt-hospitality-supplier-register.v1.json`
 * (observed 2026-10-11, status RESEARCH_CANDIDATE) and confirmed by the owner
 * as the Phase 1 source set. Each entry is a public reference to the supplier's
 * own website — no copied catalogue, price, stock or offer.
 *
 * Verification state: none has been human-reviewed as non-spam yet, so all start
 * at PENDING_VERIFICATION. A reviewer flips a row to VERIFIED_SUPPLIER only
 * after confirming the business is real and operating.
 */
export const REGISTRY_SEED: RegistryEntry[] = [
  {
    id: "reg-horeca-stars",
    name: "Horeca Stars",
    website: "https://www.horecastarseg.com/",
    category: "HOUSEKEEPING_CLEANING_CHEMICALS",
    city: null,
    note: "Commercial kitchen, tabletop serviceware, housekeeping and guest amenities.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://www.horecastarseg.com/",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-exceed-dhs",
    name: "Exceed for Distribution and Hotel Supplies",
    website: "https://exceeddhs.com/en/about-us/",
    category: "GUEST_AMENITIES",
    city: null,
    note: "Hotel supplies: housekeeping, guest amenities and commercial kitchen.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://exceeddhs.com/en/about-us/",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-mts-hotel-supply",
    name: "MTS for Hotel Supplies",
    website: "https://erp.mtshotelsupply.com/",
    category: "HOUSEKEEPING_PAPER_DISPOSABLES",
    city: null,
    note: "Housekeeping consumables and guest amenities for hotels.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://erp.mtshotelsupply.com/",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-al-qaswa",
    name: "Al-Qaswa",
    website: "https://qaswaa.net/en/blogs/Supplies-for-Restaurants-and-Hotels",
    category: "PACKAGING_DISPOSABLES",
    city: null,
    note: "Supplies for restaurants and hotels: kitchen, tabletop and FFE.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://qaswaa.net/en/blogs/Supplies-for-Restaurants-and-Hotels",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-kbk-active",
    name: "KBK Active",
    website: "https://kbkactive.com/procurement/hotels",
    category: "LINEN_TEXTILES",
    city: null,
    note: "Hotel procurement: housekeeping, linen and textiles, guest amenities, FFE.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://kbkactive.com/procurement/hotels",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-cartona",
    name: "Cartona",
    website: "https://cartona.com/",
    category: "FOOD_BEVERAGE_DRY_GOODS",
    city: "Cairo",
    note: "B2B marketplace for food and beverage, housekeeping and packaging.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://cartona.com/",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-juhayna",
    name: "Juhayna Food Industries",
    website: "https://www.juhayna.com/about-us/",
    category: "FOOD_BEVERAGE_BEVERAGES",
    city: "Cairo",
    note: "Dairy, juice and packaged food manufacturer.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://www.juhayna.com/about-us/",
    observedAt: "2026-10-11",
  },
  {
    id: "reg-domty",
    name: "Arabian Food Industries (Domty)",
    website: "https://domty.org/",
    category: "FOOD_BEVERAGE_DRY_GOODS",
    city: null,
    note: "Food manufacturer: cheese, juice and packaged food.",
    source: "RESEARCH_REGISTER",
    verification: "PENDING_VERIFICATION",
    sourceUrl: "https://domty.org/",
    observedAt: "2026-10-11",
  },
];
