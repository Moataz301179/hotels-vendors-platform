import { describe, expect, it } from "vitest";
import { isNetworkOfferVisible, unifiedSearch, type NetworkOffer, type PrivateOffer } from "@/lib/catalog/unified-search";

const priv: PrivateOffer = { sourceType: "PRIVATE", productId: "p1", supplierName: "Delta Linen", brand: "EgyLinen", name: "Bath towel 70x140", unit: "piece", unitPrice: 185, validUntil: null };
const net: NetworkOffer = { sourceType: "NETWORK", partnerName: "Partner A", brand: "BrandY", name: "Bath towel 70x140 premium", unit: "piece", unitPrice: 210, leadTimeDays: 1, validUntil: null };

describe("unified private+network search", () => {
  it("interleaves both layers so neither is hidden", () => {
    const result = unifiedSearch("towel", [priv], [net]);
    expect(result.offers).toHaveLength(2);
    expect(result.offers[0].sourceType).toBe("PRIVATE");
    expect(result.offers[1].sourceType).toBe("NETWORK");
    expect(result.counts).toEqual({ private: 1, network: 1 });
  });

  it("matches on brand as well as name", () => {
    expect(unifiedSearch("brandy", [], [net]).offers).toHaveLength(1);
  });

  it("returns both layers for an empty query up to the limit", () => {
    const result = unifiedSearch("", [priv], [net], 1);
    expect(result.offers).toHaveLength(1);
  });

  it("never shows network rows without granted permission", () => {
    const now = new Date("2026-11-17T10:00:00Z");
    expect(isNetworkOfferVisible({ validUntil: null, status: "ACTIVE" }, { permissionStatus: "PERMISSION_GRANTED", status: "ACTIVE" }, now)).toBe(true);
    expect(isNetworkOfferVisible({ validUntil: null, status: "ACTIVE" }, { permissionStatus: "PERMISSION_PENDING", status: "ACTIVE" }, now)).toBe(false);
    expect(isNetworkOfferVisible({ validUntil: new Date("2026-10-01"), status: "ACTIVE" }, { permissionStatus: "PERMISSION_GRANTED", status: "ACTIVE" }, now)).toBe(false);
    expect(isNetworkOfferVisible({ validUntil: null, status: "INACTIVE" }, { permissionStatus: "PERMISSION_GRANTED", status: "ACTIVE" }, now)).toBe(false);
  });
});
