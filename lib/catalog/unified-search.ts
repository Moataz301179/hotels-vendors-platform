/**
 * Unified search across the two permissioned catalog layers.
 *
 *  PRIVATE layer  - the hotel's own suppliers' prices (HotelVendorPrice).
 *                   Visible only to that hotel; never leaves it.
 *  NETWORK layer  - partner-platform catalog rows (NetworkCatalogItem) whose
 *                   source has PERMISSION_GRANTED. Brand and price are public
 *                   inside HV, as agreed with the partner.
 *
 * The two layers never merge identity rules: a network row always carries its
 * partner brand; a private row never appears outside its hotel.
 */

export type PrivateOffer = {
  sourceType: "PRIVATE";
  productId: string;
  supplierName: string;
  brand: string | null;
  name: string;
  unit: string;
  unitPrice: number;
  validUntil: Date | null;
};

export type NetworkOffer = {
  sourceType: "NETWORK";
  partnerName: string;
  brand: string;
  name: string;
  unit: string;
  unitPrice: number;
  leadTimeDays: number | null;
  validUntil: Date | null;
};

export type UnifiedOffer = PrivateOffer | NetworkOffer;

export type UnifiedSearchResult = {
  offers: UnifiedOffer[];
  counts: { private: number; network: number };
  note: string;
};

const PERMITTED = "PERMISSION_GRANTED";

export function isNetworkOfferVisible(
  offer: { validUntil: Date | null; status: string },
  source: { permissionStatus: string; status: string },
  at: Date = new Date(),
): boolean {
  if (source.permissionStatus !== PERMITTED) return false;
  if (source.status !== "ACTIVE") return false;
  if (offer.status !== "ACTIVE") return false;
  if (offer.validUntil && offer.validUntil.getTime() < at.getTime()) return false;
  return true;
}

export function unifiedSearch(
  query: string,
  privateOffers: readonly PrivateOffer[],
  networkOffers: readonly NetworkOffer[],
  limit = 40,
): UnifiedSearchResult {
  const needle = query.trim().toLowerCase();
  const matches = (name: string, brand: string | null) =>
    !needle || name.toLowerCase().includes(needle) || (brand ?? "").toLowerCase().includes(needle);

  const priv = privateOffers.filter((offer) => matches(offer.name, offer.brand));
  const net = networkOffers.filter((offer) => matches(offer.name, offer.brand));

  // Cheapest-first per layer keeps the hotel's decision honest; the layers are
  // interleaved so both sources appear immediately (no hidden private bias).
  priv.sort((a, b) => a.unitPrice - b.unitPrice);
  net.sort((a, b) => a.unitPrice - b.unitPrice);
  const offers: UnifiedOffer[] = [];
  for (let index = 0; index < Math.max(priv.length, net.length); index += 1) {
    if (priv[index]) offers.push(priv[index]);
    if (net[index]) offers.push(net[index]);
  }

  return {
    offers: offers.slice(0, limit),
    counts: { private: priv.length, network: net.length },
    note: "Private prices belong to your hotel only. Network prices and brands come from partners who granted permission; nothing is listed without permission.",
  };
}
