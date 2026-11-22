import { describe, expect, it } from "vitest";
import { edibleRank, firstDirectoryImage, listingArabicName, orderedOperatingGroups } from "@/lib/directory/listing-visual";
import { specificationImage } from "@/lib/directory/specification-images";

describe("listing visuals", () => {
  it("uses only an explicitly stored directory image and never infers one from a product name", () => {
    expect(firstDirectoryImage(["/catalog/rice.jpg"])).toBe("/catalog/rice.jpg");
    expect(firstDirectoryImage({ images: ["/catalog/bath-towel.jpg"] })).toBe("/catalog/bath-towel.jpg");
    expect(firstDirectoryImage({ image: "https://example.test/photo.jpg" })).toBe("https://example.test/photo.jpg");
    expect(firstDirectoryImage(null, { photo: "/catalog/guest-amenities.jpg" })).toBe("/catalog/guest-amenities.jpg");
    expect(firstDirectoryImage([])).toBeNull();
    expect(firstDirectoryImage({ name: "Long-grain white rice", category: "FOOD_BEVERAGE" })).toBeNull();
    expect(firstDirectoryImage({ image: "//evil.test/photo" })).toBeNull();
    expect(firstDirectoryImage({ image: "javascript:alert(1)" })).toBeNull();
  });

  it("maps reviewed specification names to local catalog photographs without category-cover inference", () => {
    expect(specificationImage("Long-grain white rice")).toBe("/catalog/rice.jpg");
    expect(specificationImage("Frozen chicken breast")).toBe("/catalog/chicken.jpg");
    expect(specificationImage("Orange juice")).toBe("/catalog/juice.jpg");
    expect(specificationImage("Still mineral water, 330 ml")).toBe("/catalog/water.jpg");
    expect(specificationImage("Stainless steel gastronorm food pan")).toBe("/catalog/gastronorm-pan.jpg");
    expect(specificationImage("Lobby armchair")).toBe("/catalog/lobby-armchair.jpg");
    expect(specificationImage("White bath towel, 70 × 140 cm")).toBe("/catalog/bath-towel.jpg");
    expect(specificationImage("Guest-room television")).toBe("/catalog/guest-tv.jpg");
    expect(specificationImage("Portable fire extinguisher")).toBe("/catalog/fire-extinguisher.jpg");
    expect(specificationImage("Long-grain white rice")).not.toMatch(/^https?:/);
    // Unknown or unrelated items must not receive a guessed photo.
    expect(specificationImage("Glass and mirror cleaner")).toBeNull();
    expect(specificationImage("Network access switch")).toBeNull();
    expect(specificationImage("Guest shampoo, single use")).toBeNull();
  });

  it("puts food and beverage first and shows its Arabic name", () => {
    expect(orderedOperatingGroups(["Engineering & maintenance", "Restaurants & bars", "Uniforms & workwear"])[0]).toBe("Restaurants & bars");
    expect(edibleRank("Dry grocery")).toBeLessThan(edibleRank("Kitchen food preparation"));
    expect(listingArabicName("Long-grain white rice", null)).toBe("أرز أبيض طويل الحبة");
    expect(listingArabicName("Long-grain white rice", "أرز محفوظ")).toBe("أرز محفوظ");
  });
});
