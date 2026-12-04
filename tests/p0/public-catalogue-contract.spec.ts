import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homepage = readFileSync("app/(marketing)/page.tsx", "utf8");
const editorial = readFileSync("components/marketing/homepage-editorial.tsx", "utf8");
const gallery = readFileSync("components/marketing/real-supplier-product-gallery.tsx", "utf8");
const marketplacePage = readFileSync("app/(marketing)/marketplace/page.tsx", "utf8");
const registryVisuals = readFileSync("lib/registry/supplier-visuals.ts", "utf8");
const operatingTaxonomy = readFileSync("lib/directory/operating-category.ts", "utf8");
const supplierCard = readFileSync("components/registry/supplier-card.tsx", "utf8");
const translations = readFileSync("lib/i18n/translations/ui.ts", "utf8");

describe("public catalogue taxonomy and product links", () => {
  it("keeps in-room equipment under guest rooms and technology on its real ICT codes", () => {
    expect(homepage).toContain('categories: ["GUEST_AMENITIES", "IN_ROOM_EQUIPMENT"]');
    expect(homepage).toContain('categories: ["ICT_AV", "AV_SYSTEMS", "ICT_NETWORKS"]');
    expect(homepage).not.toContain('categories: ["IN_ROOM_EQUIPMENT"]');
    expect(registryVisuals).toContain("IN_ROOM_EQUIPMENT: 'Guest rooms & amenities'");
    expect(registryVisuals).not.toContain("IN_ROOM_EQUIPMENT: 'Hotel technology'");
    expect(operatingTaxonomy).toContain('IN_ROOM_EQUIPMENT: { code: "IN_ROOM_EQUIPMENT", group: "Guest rooms & amenities"');
    expect(supplierCard).toContain("IN_ROOM_EQUIPMENT: '03'");
  });

  it("uses one neutral exact-ID marketplace action on public product cards", () => {
    for (const source of [editorial, gallery]) {
      expect(source).toContain('href={`/marketplace?productId=${encodeURIComponent(product.id)}`}');
      expect(source).toContain('t("products.viewInMarketplace")');
      expect(source).not.toContain("intent=spec-sheet");
      expect(source).not.toContain("intent=sample-quote");
      expect(source).not.toContain('t("products.requestSpec")');
      expect(source).not.toContain('t("products.quoteSample")');
    }
  });

  it("resolves the exact catalogue ID on the public marketplace page", () => {
    expect(marketplacePage).toContain("productId?: string | string[]");
    expect(marketplacePage).toContain("getRealSupplierProductsByIds([selectedProductId])");
  });

  it("retains the neutral action in both locales without retired claims", () => {
    expect(translations).toContain('"products.viewInMarketplace": "View in marketplace"');
    expect(translations).toContain('"products.viewInMarketplace": "عرض في السوق"');
    expect(translations).not.toContain('"products.requestSpec"');
    expect(translations).not.toContain('"products.quoteSample"');
  });
});
