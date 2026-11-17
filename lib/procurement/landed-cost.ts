/**
 * True All-In Cost Engine.
 *
 * Headline quote price is not what a hotel pays. This engine computes the
 * landed cost per line: unit price × qty + zone delivery + VAT + COD/transfer
 * fees + an explicit breakage allowance — and flags quotes that only look
 * cheap after the destination reality is applied.
 *
 * Pure functions; rate card is policy configuration, clearly labelled, and
 * adjustable per tenant later.
 */

export type DestinationZone =
  | "Cairo" | "Giza" | "Alexandria" | "NorthCoast" | "Hurghada" | "Sharm" | "LuxorAswan" | "Delta";

export type ZoneRate = {
  /** Fixed per-delivery fee in EGP. */
  deliveryFixed: number;
  /** Per-kilogram component in EGP (0 when weight is unknown). */
  deliveryPerKg: number;
  label: string;
};

/** Policy defaults (EGP). Adjustable; every calculation shows the rate used. */
export const ZONE_RATES: Record<DestinationZone, ZoneRate> = {
  Cairo: { deliveryFixed: 250, deliveryPerKg: 1.5, label: "Cairo" },
  Giza: { deliveryFixed: 275, deliveryPerKg: 1.75, label: "Giza" },
  Delta: { deliveryFixed: 450, deliveryPerKg: 2.5, label: "Delta" },
  Alexandria: { deliveryFixed: 500, deliveryPerKg: 2.5, label: "Alexandria" },
  NorthCoast: { deliveryFixed: 950, deliveryPerKg: 4, label: "North Coast" },
  Hurghada: { deliveryFixed: 1_450, deliveryPerKg: 6, label: "Hurghada" },
  Sharm: { deliveryFixed: 1_750, deliveryPerKg: 7, label: "Sharm El-Sheikh" },
  LuxorAswan: { deliveryFixed: 1_600, deliveryPerKg: 6.5, label: "Luxor / Aswan" },
};

const VAT_RATE = 0.14;
const COD_RATE = 0.015;
const COD_CAP = 750;
const DEFAULT_BREAKAGE_RATE = 0.01;
/** Flag when landed cost exceeds the quote by this fraction. */
const CHEAP_QUOTE_THRESHOLD = 0.08;

export function zoneForCity(city: string | null | undefined): DestinationZone {
  const value = (city ?? "").trim().toLowerCase();
  if (!value) return "Cairo";
  if (/hurghada|el gouna|safaga|soma bay|marsa alam|red sea/.test(value)) return "Hurghada";
  if (/sharm|dahab|nuweiba|taba|sinai/.test(value)) return "Sharm";
  if (/luxor|aswan|qena|sohag|minya|assiut|upper egypt/.test(value)) return "LuxorAswan";
  if (/north coast|matrouh|marassi|hacienda|sahel/.test(value)) return "NorthCoast";
  if (/alexandria/.test(value)) return "Alexandria";
  if (/delta|mansoura|tanta|zagazig|ismailia|port said/.test(value)) return "Delta";
  if (/giza|6th of october|sheikh zayed|october/.test(value)) return "Giza";
  return "Cairo";
}

export type LandedCostInput = {
  /** Headline unit price from the quote. */
  unitPrice: number;
  quantity: number;
  destination: DestinationZone;
  /** Total weight in kg when known (drives the per-kg component). */
  totalWeightKg?: number | null;
  /** Whether the quoted unit price already includes VAT. */
  priceIncludesVat?: boolean;
  /** Payment method used by the quote (COD adds a capped fee). */
  paymentMethod?: "COD" | "TRANSFER" | "CREDIT";
  /** Supplier-specific breakage/return allowance as a fraction (default 1%). */
  breakageRate?: number;
  /** Reference average unit price from the last 3 delivered orders, if known. */
  lastThreeAverageUnitPrice?: number | null;
};

export type LandedCostResult = {
  destinationZone: DestinationZone;
  zoneLabel: string;
  quotedTotal: number;
  landedTotal: number;
  landedPerUnit: number;
  breakdown: {
    goods: number;
    delivery: number;
    deliveryPerKg: number;
    vat: number;
    codFee: number;
    breakage: number;
  };
  lastThreeAverageUnitPrice: number | null;
  flags: string[];
  basis: string;
};

const money = (value: number) => Number(value.toFixed(2));

export function computeLandedCost(input: LandedCostInput): LandedCostResult {
  if (!Number.isFinite(input.unitPrice) || input.unitPrice < 0) throw new Error("INVALID_UNIT_PRICE");
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) throw new Error("INVALID_QUANTITY");
  const rate = ZONE_RATES[input.destination];
  const quantity = Math.ceil(input.quantity);

  const goods = input.unitPrice * quantity;
  const quotedTotal = money(goods + (input.priceIncludesVat ? 0 : 0));
  const deliveryPerKg = input.totalWeightKg && input.totalWeightKg > 0 ? rate.deliveryPerKg * input.totalWeightKg : 0;
  const delivery = rate.deliveryFixed + deliveryPerKg;
  const goodsWithVat = input.priceIncludesVat ? goods : goods * (1 + VAT_RATE);
  const vat = input.priceIncludesVat ? 0 : goods * VAT_RATE;
  const codFee = input.paymentMethod === "COD" ? Math.min(goods * COD_RATE, COD_CAP) : 0;
  const breakage = goods * (input.breakageRate ?? DEFAULT_BREAKAGE_RATE);

  const landedTotal = money(goodsWithVat + delivery + codFee + breakage);
  const landedPerUnit = money(landedTotal / quantity);
  const flags: string[] = [];
  const overhead = landedTotal - goods;
  if (goods > 0 && overhead / goods > CHEAP_QUOTE_THRESHOLD) {
    flags.push(
      `Landed cost is ${Math.round((overhead / goods) * 100)}% above the quoted goods value — delivery to ${rate.label} and fees are the difference.`,
    );
  }
  if (input.lastThreeAverageUnitPrice != null && input.lastThreeAverageUnitPrice > 0) {
    const delta = (input.unitPrice - input.lastThreeAverageUnitPrice) / input.lastThreeAverageUnitPrice;
    if (Math.abs(delta) > 0.05) {
      flags.push(
        delta > 0
          ? `This quote is ${Math.round(delta * 100)}% above your last three delivered orders.`
          : `This quote is ${Math.round(-delta * 100)}% below your last three delivered orders — verify the specification.`,
      );
    }
  }

  return {
    destinationZone: input.destination,
    zoneLabel: rate.label,
    quotedTotal,
    landedTotal,
    landedPerUnit,
    breakdown: {
      goods: money(goods),
      delivery: money(delivery),
      deliveryPerKg: money(deliveryPerKg),
      vat: money(vat),
      codFee: money(codFee),
      breakage: money(breakage),
    },
    lastThreeAverageUnitPrice: input.lastThreeAverageUnitPrice ?? null,
    flags,
    basis: `Zone ${rate.label}: delivery fixed ${rate.deliveryFixed} EGP${rate.deliveryPerKg ? ` + ${rate.deliveryPerKg} EGP/kg` : ""} · VAT 14%${input.paymentMethod === "COD" ? ` · COD ${(COD_RATE * 100).toFixed(1)}% (cap ${COD_CAP} EGP)` : ""} · breakage ${((input.breakageRate ?? DEFAULT_BREAKAGE_RATE) * 100).toFixed(1)}%`,
  };
}
