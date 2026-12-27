import { Prisma } from "@prisma/client";

const D = Prisma.Decimal;
type Quantity = Prisma.Decimal.Value;
type Driver = { occupiedRooms: Quantity; perRoom: Quantity } | { guests: Quantity; perGuest: Quantity };

export function requirement(driver: Driver, stock: Quantity, incoming: Quantity) {
  const [count, norm] = "guests" in driver ? [driver.guests, driver.perGuest] : [driver.occupiedRooms, driver.perRoom];
  if (![count, norm, stock, incoming].every(value => new D(value).isFinite() && new D(value).gte(0))) return null;
  const balance = new D(stock).plus(incoming).minus(new D(count).times(norm));
  return { quantity: D.max(0, balance.neg()), carry: D.max(0, balance) };
}

export function demandQuantity(driver: Driver): Prisma.Decimal {
  const [count, norm] = "guests" in driver ? [driver.guests, driver.perGuest] : [driver.occupiedRooms, driver.perRoom];
  return new D(count).times(norm);
}

/**
 * A lot of supply with the day it stops being usable. `null` means durable
 * stock that never expires.
 */
export type SupplyLot = { quantity: Prisma.Decimal; expiresOn: string | null };

/**
 * Consume one day's demand from dated supply lots, earliest expiry first.
 *
 * Perishable supply is constrained by shelf life: a lot whose expiry date is
 * before the day is waste — it cannot cover demand and is not carried forward.
 * A delivery can therefore only cover demand that falls on or before its
 * expiry, which is the delivery-frequency limit in numbers. Durable lots have
 * a null expiry and never expire.
 */
export function consumeDatedSupply(day: string, demand: Prisma.Decimal, lots: SupplyLot[]) {
  if (!demand.isFinite() || demand.isNegative()) return null;
  if (lots.some(lot => !lot.quantity.isFinite() || lot.quantity.isNegative())) return null;

  let expired = new D(0);
  const live: SupplyLot[] = [];
  for (const lot of lots) {
    if (lot.expiresOn !== null && lot.expiresOn < day) expired = expired.plus(lot.quantity);
    else live.push({ quantity: lot.quantity, expiresOn: lot.expiresOn });
  }
  live.sort((a, b) => {
    if (a.expiresOn === b.expiresOn) return 0;
    if (a.expiresOn === null) return 1;
    if (b.expiresOn === null) return -1;
    return a.expiresOn < b.expiresOn ? -1 : 1;
  });

  let need = demand;
  const remaining: SupplyLot[] = [];
  for (const lot of live) {
    const used = D.min(lot.quantity, need);
    need = need.minus(used);
    const left = lot.quantity.minus(used);
    if (left.gt(0)) remaining.push({ quantity: left, expiresOn: lot.expiresOn });
  }

  return {
    quantity: need,
    carry: remaining.reduce((sum, lot) => sum.plus(lot.quantity), new D(0)),
    remaining,
    expired,
  };
}

export type FxRecord = { fromCurrency: string; toCurrency: string; asOfDay: Date | string; rate: Prisma.Decimal; source: string | null };
export type FxQuote = { rate: Prisma.Decimal; asOfDay: string; source: string | null; inverted: boolean };

const asDay = (value: Date | string) => (value instanceof Date ? value : new Date(value)).toISOString().slice(0, 10);

/**
 * The recorded rate to convert from -> to using the latest record on or before
 * asOf. A directly recorded pair wins; otherwise the inverse of the reverse
 * pair is used (1 / rate). Same currency is 1; no record is null — never a
 * guessed rate.
 */
export function resolveFx(records: FxRecord[], from: string, to: string, asOf: string): FxQuote | null {
  const f = from.toUpperCase();
  const t = to.toUpperCase();
  if (f === t) return { rate: new D(1), asOfDay: asOf, source: null, inverted: false };
  let direct: FxRecord | null = null;
  let reverse: FxRecord | null = null;
  for (const record of records) {
    const day = asDay(record.asOfDay);
    if (day > asOf || !record.rate.isFinite() || record.rate.lte(0)) continue;
    const pair = `${record.fromCurrency.toUpperCase()}->${record.toCurrency.toUpperCase()}`;
    if (pair === `${f}->${t}`) {
      if (!direct || day > asDay(direct.asOfDay)) direct = record;
    } else if (pair === `${t}->${f}`) {
      if (!reverse || day > asDay(reverse.asOfDay)) reverse = record;
    }
  }
  if (direct) return { rate: direct.rate, asOfDay: asDay(direct.asOfDay), source: direct.source, inverted: false };
  if (reverse) return { rate: new D(1).div(reverse.rate), asOfDay: asDay(reverse.asOfDay), source: reverse.source, inverted: true };
  return null;
}

export function convertCurrency(amount: Prisma.Decimal, from: string, to: string, quote: FxQuote | null): Prisma.Decimal | null {
  if (from.toUpperCase() === to.toUpperCase()) return amount;
  if (!quote || !quote.rate.isFinite() || quote.rate.lte(0)) return null;
  return amount.times(quote.rate);
}

/**
 * Age a unit price from the month it was recorded to the delivery month at a
 * recorded annual rate. Monthly compounding: six months at 21% is sqrt(1.21).
 */
export function agePrice(unitPrice: Prisma.Decimal, priceAsOf: Date, deliveryDate: Date, annualRate: Prisma.Decimal): Prisma.Decimal {
  if (!annualRate.isFinite() || annualRate.lt(0)) return unitPrice;
  const months = Math.max(0, (deliveryDate.getUTCFullYear() - priceAsOf.getUTCFullYear()) * 12 + (deliveryDate.getUTCMonth() - priceAsOf.getUTCMonth()));
  if (months === 0 || annualRate.isZero()) return unitPrice;
  return unitPrice.times(new D(1).plus(annualRate).pow(new D(months).div(12)));
}

export function budgetGate(quantity: Prisma.Decimal | null, price: Quantity | null, available: Prisma.Decimal | null) {
  if (quantity?.isZero()) return { decision: "fund", impact: "Available supply covers forecast service.", spend: new D(0) } as const;
  if (quantity === null || price === null || new D(price).isNegative() || available === null)
    return { decision: "flag", impact: "Service coverage needs review because demand, stock, price or budget evidence is incomplete.", spend: null } as const;
  const cost = quantity.times(price).toDecimalPlaces(2, D.ROUND_CEIL);
  if (cost.gt(available)) return { decision: "defer", impact: "The budget cannot cover this purchase. Planned service faces a shortage on the delivery date.", spend: null } as const;
  return { decision: "fund", impact: "The period budget covers the purchase needed to maintain planned service.", spend: cost } as const;
}
