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

export function budgetGate(quantity: Prisma.Decimal | null, price: Quantity | null, available: Prisma.Decimal | null) {
  if (quantity?.isZero()) return { decision: "fund", impact: "Available supply covers forecast service.", spend: new D(0) } as const;
  if (quantity === null || price === null || new D(price).isNegative() || available === null)
    return { decision: "flag", impact: "Service coverage needs review because demand, stock, price or budget evidence is incomplete.", spend: null } as const;
  const cost = quantity.times(price).toDecimalPlaces(2, D.ROUND_CEIL);
  if (cost.gt(available)) return { decision: "defer", impact: "The budget cannot cover this purchase. Planned service faces a shortage on the delivery date.", spend: null } as const;
  return { decision: "fund", impact: "The period budget covers the purchase needed to maintain planned service.", spend: cost } as const;
}
