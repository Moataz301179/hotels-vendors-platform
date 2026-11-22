import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const directory = readFileSync(join(root, "components/marketing/marketplace-directory.tsx"), "utf8");
const visuals = readFileSync(join(root, "lib/directory/listing-visual.ts"), "utf8");
const taxonomy = readFileSync(join(root, "lib/directory/operating-category.ts"), "utf8");
const specification = readFileSync(join(root, "lib/directory/specification-images.ts"), "utf8");
const areaImages = readFileSync(join(root, "components/v2/procurement-console.tsx"), "utf8");

describe("public marketplace sourcing-area entry points", () => {
  it("exposes every controlled HoReCa family in the operating taxonomy", () => {
    for (const category of [
      "Restaurants & bars",
      "Housekeeping & laundry",
      "Guest rooms & amenities",
      "Engineering & maintenance",
      "Furniture, fixtures & outdoor",
      "Hotel services",
    ]) {
      expect(taxonomy, `operating taxonomy must contain ${category}`).toContain(`"${category}"`);
    }
    expect(visuals).toContain('"Restaurants & bars": "Food & beverage"');
  });

  it("uses reviewed local catalog images and never a remote stock source", () => {
    expect(specification).toContain("/catalog/rice.jpg");
    expect(specification).toContain("/catalog/bath-towel.jpg");
    expect(areaImages).toContain("/catalog/guest-amenities.jpg");
    expect(directory).toContain("RealSupplierProductGallery");
    expect(directory).toContain("firstDirectoryImage");
    expect(directory).toContain("specificationImage");
    expect(directory).not.toContain("getProductImage");
    expect(directory).not.toContain("unsplash");
    expect(visuals).not.toContain("unsplash");
    expect(visuals).not.toContain("wikimedia");
    expect(specification).not.toContain("unsplash");
  });
});
