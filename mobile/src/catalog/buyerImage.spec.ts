import { describe, expect, it } from "vitest";
import { buyerImageSource } from "./buyerImage";

describe("buyer image source", () => {
  it("sends a token only to the first-party image proxy", () => {
    expect(buyerImageSource("/api/v2/catalog/products/product-1/images/0", "https://www.hotelsvendors.com", "clerk-token"))
      .toEqual({ uri: "https://www.hotelsvendors.com/api/v2/catalog/products/product-1/images/0?w=360", headers: { Authorization: "Bearer clerk-token" } });
    expect(buyerImageSource("https://supplier.example/image.jpg", "https://www.hotelsvendors.com", "clerk-token")).toBeNull();
    expect(buyerImageSource("//supplier.example/image.jpg", "https://www.hotelsvendors.com", "clerk-token")).toBeNull();
    expect(buyerImageSource("/api/v2/catalog/products/product-1/images/0?redirect=https://supplier.example", "https://www.hotelsvendors.com", "clerk-token")).toBeNull();
  });
});
