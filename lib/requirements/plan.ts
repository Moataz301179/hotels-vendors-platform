import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { hasHotelScope } from "@/lib/tenant/property-scope";
import { agePrice, budgetGate, consumeDatedSupply, convertCurrency, demandQuantity, resolveFx, type FxQuote, type SupplyLot } from "./engine";

export type PlanActor = { platformRole: string; tenantId: string; hotelId?: string | null; role?: string | null; id?: string };
const D = Prisma.Decimal;
export const dayKey = (day: Date) => day.toISOString().slice(0, 10);

type Decision = { decision: "fund" | "defer" | "flag"; impact: string; spend: Prisma.Decimal | null };
const flag = (impact: string): Decision => ({ decision: "flag", spend: null, impact });

/**
 * The one property-scope rule shared by the reader (plan) and the writer
 * (sense): a HOTEL actor reaches only properties in its tenant and, when bound
 * to a hotel, only that hotel; an ADMIN reaches only managed hotel tenants.
 */
export async function findPropertyForActor(actor: PlanActor, propertyId: string) {
  const managed = actor.platformRole === "ADMIN" ? await managedHotelTenants(actor.tenantId) : null;
  if ((actor.platformRole !== "HOTEL" && !managed) || !hasHotelScope(actor)) return null;
  return prisma.property.findFirst({
    where: { id: propertyId, deletedAt: null, tenantId: managed ? { in: managed.map(t => t.id) } : actor.tenantId,
      ...(actor.platformRole === "HOTEL" && actor.hotelId ? { hotelId: actor.hotelId } : {}) },
    select: { id: true, name: true, hotelId: true, tenantId: true, roomCount: true, city: true, revenueCurrency: true },
  });
}

export async function propertiesForActor(actor: PlanActor) {
  const managed = actor.platformRole === "ADMIN" ? await managedHotelTenants(actor.tenantId) : null;
  if ((actor.platformRole !== "HOTEL" && !managed) || !hasHotelScope(actor)) return [];
  return prisma.property.findMany({
    where: { deletedAt: null, tenantId: managed ? { in: managed.map(t => t.id) } : actor.tenantId,
      ...(actor.platformRole === "HOTEL" && actor.hotelId ? { hotelId: actor.hotelId } : {}) },
    select: { id: true, name: true, city: true, roomCount: true, tenantId: true, hotelId: true, revenueCurrency: true },
    orderBy: { name: "asc" }, take: 200,
  });
}

type PlanProperty = { id: string; name: string; hotelId: string; tenantId: string; roomCount: number | null; city: string; revenueCurrency: string | null };
type PlanScope = { propertyId: string; tenantId: string; hotelId: string };

const productFields = { name: true, unitOfMeasure: true, unitPrice: true, currency: true, shelfLifeDays: true, leadTimeDays: true, minOrderQty: true, updatedAt: true } as const;
const monthsFor = (days: Date[]) => [...new Set(days.map(d => dayKey(d).slice(0, 7)))];

/**
 * Batch load of every plan input for one or many properties in a single
 * read-only transaction. Group reads use one call for all properties instead
 * of one transaction per property.
 */
async function loadPlanData(scopes: PlanScope[], today: Date, end: Date, months: string[]) {
  const unique = scopes.filter((scope, index) => scopes.findIndex(item => item.propertyId === scope.propertyId) === index);
  const hotelKeys = new Map<string, { tenantId: string; hotelId: string }>();
  for (const scope of unique) hotelKeys.set(`${scope.tenantId}:${scope.hotelId}`, { tenantId: scope.tenantId, hotelId: scope.hotelId });
  const hotels = [...hotelKeys.values()];
  const monthYears = months.map(m => ({ year: Number(m.slice(0, 4)), monthNum: Number(m.slice(5)) }));
  const forecastWhere: Prisma.ConsumptionForecastWhereInput = hotels.length === 1
    ? { tenantId: hotels[0].tenantId, hotelId: hotels[0].hotelId, product: { deletedAt: null }, OR: monthYears }
    : { OR: hotels.map(hotel => ({ tenantId: hotel.tenantId, hotelId: hotel.hotelId, product: { deletedAt: null }, OR: monthYears })) };
  const perProperty = <T>(build: (scope: PlanScope) => T): T | { OR: T[] } => unique.length === 1 ? build(unique[0]) : { OR: unique.map(build) };
  const openingWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, day: today }) as Prisma.RequirementOpeningStockWhereInput) as Prisma.RequirementOpeningStockWhereInput;
  const guestWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, day: { gte: today, lt: end }, product: { deletedAt: null } }) as Prisma.RequirementGuestNormWhereInput) as Prisma.RequirementGuestNormWhereInput;
  const budgetWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, asOfDay: today, periodStart: { lt: end }, periodEnd: { gte: today } }) as Prisma.RequirementBudgetBalanceWhereInput) as Prisma.RequirementBudgetBalanceWhereInput;
  const deliveryWhere = perProperty(scope => ({ order: { propertyId: scope.propertyId, tenantId: scope.tenantId, hotelId: scope.hotelId, deletedAt: null, status: { in: ["CONFIRMED", "IN_TRANSIT"] as string[] }, OR: [{ estimatedDelivery: { gte: today, lt: end } }, { estimatedDelivery: null, deliveryDate: { gte: today, lt: end } }] } }) as Prisma.OrderItemWhereInput) as Prisma.OrderItemWhereInput;
  const fxWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, asOfDay: { lte: today } }) as Prisma.RequirementFxRateWhereInput) as Prisma.RequirementFxRateWhereInput;
  const inflationWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, asOfDay: { lte: today } }) as Prisma.RequirementInflationIndexWhereInput) as Prisma.RequirementInflationIndexWhereInput;
  const shouldCostWhere = perProperty(scope => ({ propertyId: scope.propertyId, tenantId: scope.tenantId, asOfDay: { lte: today } }) as Prisma.RequirementShouldCostWhereInput) as Prisma.RequirementShouldCostWhereInput;

  const [forecasts, stocks, guests, budgets, deliveries, fxRates, inflationRows, shouldCosts] = await prisma.$transaction([
    prisma.consumptionForecast.findMany({ where: forecastWhere, include: { product: { select: productFields } }, orderBy: [{ productId: "asc" }, { id: "asc" }] }),
    prisma.requirementOpeningStock.findMany({ where: openingWhere }),
    prisma.requirementGuestNorm.findMany({ where: guestWhere, include: { product: { select: productFields } } }),
    prisma.requirementBudgetBalance.findMany({ where: budgetWhere }),
    prisma.orderItem.findMany({ where: deliveryWhere, select: { id: true, productId: true, quantity: true, receivedQuantity: true, order: { select: { estimatedDelivery: true, deliveryDate: true, propertyId: true, tenantId: true } } } }),
    prisma.requirementFxRate.findMany({ where: fxWhere, orderBy: [{ asOfDay: "desc" }] }),
    prisma.requirementInflationIndex.findMany({ where: inflationWhere, orderBy: [{ asOfDay: "desc" }] }),
    prisma.requirementShouldCost.findMany({ where: shouldCostWhere, orderBy: [{ asOfDay: "desc" }] }),
  ], { isolationLevel: "RepeatableRead" });
  // Latest inflation row per property (the original query took findFirst ordered desc).
  const inflation: typeof inflationRows = [];
  const seenInflation = new Set<string>();
  for (const row of inflationRows) {
    if (seenInflation.has(row.propertyId)) continue;
    seenInflation.add(row.propertyId);
    inflation.push(row);
  }
  return { forecasts, stocks, guests, budgets, deliveries, fxRates, inflation, shouldCosts };
}

type PlanData = Awaited<ReturnType<typeof loadPlanData>>;

/** One batched input transaction for every property in a group view. */
export async function loadPlanDataForGroup(properties: Array<{ id: string; tenantId: string; hotelId: string }>, today: Date, days: Date[]) {
  const end = new Date(today.getTime() + 7 * 86400000);
  const all = properties.length === 0
    ? { forecasts: [], stocks: [], guests: [], budgets: [], deliveries: [], fxRates: [], inflation: [], shouldCosts: [] } satisfies PlanData
    : await loadPlanData(properties.map(property => ({ propertyId: property.id, tenantId: property.tenantId, hotelId: property.hotelId })), today, end, monthsFor(days));
  return { dataFor: (property: { id: string; tenantId: string; hotelId: string }) => slicePlanData(property, all) };
}

function slicePlanData(property: { id: string; tenantId: string; hotelId: string }, all: PlanData) {
  return {
    forecasts: all.forecasts.filter(row => row.tenantId === property.tenantId && row.hotelId === property.hotelId),
    stocks: all.stocks.filter(row => row.propertyId === property.id && row.tenantId === property.tenantId),
    guests: all.guests.filter(row => row.propertyId === property.id && row.tenantId === property.tenantId),
    budgets: all.budgets.filter(row => row.propertyId === property.id && row.tenantId === property.tenantId),
    deliveries: all.deliveries.filter(row => row.order.propertyId === property.id && row.order.tenantId === property.tenantId),
    fxRates: all.fxRates.filter(row => row.propertyId === property.id && row.tenantId === property.tenantId),
    inflation: all.inflation.find(row => row.propertyId === property.id && row.tenantId === property.tenantId) ?? null,
    shouldCosts: all.shouldCosts.filter(row => row.propertyId === property.id && row.tenantId === property.tenantId),
  };
}

export async function propertyPlan(actor: PlanActor, propertyId: string, now = new Date()) {
  const property = await findPropertyForActor(actor, propertyId);
  if (!property) return null;
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));
  const end = new Date(today.getTime() + 7 * 86400000);
  const all = await loadPlanData([{ propertyId, tenantId: property.tenantId, hotelId: property.hotelId }], today, end, monthsFor(days));
  return computePropertyPlan(property, slicePlanData({ id: propertyId, tenantId: property.tenantId, hotelId: property.hotelId }, all), now, today, days);
}

export function computePropertyPlan(
  property: Pick<PlanProperty, "id" | "name" | "roomCount" | "revenueCurrency">,
  data: ReturnType<typeof slicePlanData>,
  now: Date, today: Date, days: Date[],
) {
  const propertyId = property.id;
  const { forecasts, stocks, guests, budgets, deliveries, fxRates, inflation, shouldCosts } = data;
  const openingStocks = new Map(stocks.map(s => [s.productId, s.quantity]));
  const lotsByProduct = new Map<string, SupplyLot[]>();
  const shouldCostByProduct = new Map<string, (typeof shouldCosts)[number]>();
  for (const row of shouldCosts) if (!shouldCostByProduct.has(row.productId)) shouldCostByProduct.set(row.productId, row);
  const products = new Map([...forecasts, ...guests].map(row => [row.productId, row.product]));
  const ids = [...products.keys()].sort();
  const todayKey = dayKey(today);
  const isoDay = (value: Date | string) => (value instanceof Date ? value : new Date(value)).toISOString().slice(0, 10);
  const shiftDay = (date: string, offset: number) => dayKey(new Date(Date.parse(date + "T00:00:00.000Z") + offset * 86400000));
  const revenueCurrency = property.revenueCurrency ? property.revenueCurrency.toUpperCase() : null;
  const rows = [];

  for (const day of days) {
    const date = dayKey(day);
    for (const productId of ids) {
      const product = products.get(productId)!;
      // Shelf life: a positive number of days means every lot expires that many
      // days after it is usable (opening stock is counted from today because its
      // age is not recorded; a delivery expires from its delivery date). A null
      // or zero shelf life is durable stock that never expires.
      const shelfLifeDays = typeof product.shelfLifeDays === "number" && product.shelfLifeDays > 0 ? product.shelfLifeDays : null;
      const leadTimeDays = typeof product.leadTimeDays === "number" && product.leadTimeDays > 0 ? product.leadTimeDays : 0;
      const minOrderQty = typeof product.minOrderQty === "number" && product.minOrderQty > 1 ? product.minOrderQty : 1;
      const monthly = forecasts.filter(f => f.productId === productId && f.year === day.getUTCFullYear() && f.monthNum === day.getUTCMonth() + 1);
      const forecast = monthly.length === 1 ? monthly[0] : null;
      // The recorded seasonal factor scales the room-based norm; a missing or
      // non-positive factor means an ordinary month (1).
      const seasonalityFactor = forecast && Number.isFinite(forecast.seasonalityFactor) && forecast.seasonalityFactor > 0 ? forecast.seasonalityFactor : 1;
      const guest = guests.find(g => g.productId === productId && dayKey(g.day) === date);
      const driver = guest ? { guests: guest.guests, perGuest: guest.perGuest } :
        forecast && property.roomCount !== null && forecast.occupancyRate >= 0 && forecast.occupancyRate <= 1 ?
          { occupiedRooms: new D(property.roomCount).times(forecast.occupancyRate), perRoom: new D(forecast.consumptionPerOccupiedRoom).times(seasonalityFactor) } : null;
      const arriving = deliveries.filter(i => i.productId === productId && dayKey((i.order.estimatedDelivery ?? i.order.deliveryDate)!) === date);
      // A product without an opening-stock row has no supply evidence, so its
      // requirement stays unknown rather than guessed.
      if (!lotsByProduct.has(productId) && date === todayKey && openingStocks.has(productId)) {
        lotsByProduct.set(productId, [{ quantity: openingStocks.get(productId)!, expiresOn: shelfLifeDays === null ? null : shiftDay(todayKey, shelfLifeDays) }]);
      }
      const supply = lotsByProduct.get(productId);
      let net: { quantity: Prisma.Decimal; orderQuantity: Prisma.Decimal; carry: Prisma.Decimal; expired: Prisma.Decimal } | null = null;
      if (driver && supply) {
        const arrivalLots: SupplyLot[] = arriving.flatMap(item => {
          const quantity = new D(Math.max(0, item.quantity - (item.receivedQuantity ?? 0)));
          return quantity.gt(0) ? [{ quantity, expiresOn: shelfLifeDays === null ? null : shiftDay(date, shelfLifeDays) }] : [];
        });
        const consumed = consumeDatedSupply(date, demandQuantity(driver), [...supply, ...arrivalLots]);
        if (consumed) {
          // Minimum order: a purchase is at least the supplier's minimum. The
          // excess arrives on the same day and carries as a dated lot (so it can
          // expire if the product is perishable).
          let orderQuantity = consumed.quantity;
          if (consumed.quantity.gt(0) && minOrderQty > 1) {
            orderQuantity = D.max(consumed.quantity, new D(minOrderQty));
            const excess = orderQuantity.minus(consumed.quantity);
            if (excess.gt(0)) consumed.remaining.push({ quantity: excess, expiresOn: shelfLifeDays === null ? null : shiftDay(date, shelfLifeDays) });
          }
          const carry = consumed.remaining.reduce((sum, lot) => sum.plus(lot.quantity), new D(0));
          lotsByProduct.set(productId, consumed.remaining);
          net = { quantity: consumed.quantity, orderQuantity, carry, expired: consumed.expired };
        } else {
          lotsByProduct.delete(productId);
        }
      } else {
        lotsByProduct.delete(productId);
      }

      const orderBy = shiftDay(date, -leadTimeDays);
      // A budget candidate is exactly one active budget; when more than one
      // currency is active, a single currency matching the product wins.
      const activeBudgets = budgets.filter(b => b.periodStart <= day && b.periodEnd >= day);
      const matchingBudgets = activeBudgets.filter(b => b.currency === product.currency);
      const budget = matchingBudgets.length === 1 ? matchingBudgets[0] : activeBudgets.length === 1 ? activeBudgets[0] : null;

      const evidence: Record<string, unknown> = {
        forecastId: forecast?.id ?? null, openingStockDay: supply ? todayKey : null, guestNormDay: guest ? date : null,
        budgetPeriodStart: budget ? dayKey(budget.periodStart) : null, deliveryItemIds: arriving.map(i => i.id),
        leadTimeDays, orderBy, shelfLifeDays, seasonalityFactor, minOrderQty,
        orderQuantity: net?.orderQuantity.toString() ?? null, expiredToday: net !== null && net.expired.gt(0) ? net.expired.toString() : null,
      };

      // Lead time: a purchase for this delivery date must be placed by orderBy.
      // If that day has already passed, the line is flagged instead of funded.
      const late = net !== null && net.orderQuantity.gt(0) && leadTimeDays > 0 && orderBy < todayKey;
      let gate: Decision | null = null;
      let savingsVsBaseline: string | null = null;
      let revenueCost: string | null = null;

      if (late) {
        gate = flag(`Lead time of ${leadTimeDays} day${leadTimeDays === 1 ? "" : "s"} means this delivery must be ordered by ${orderBy}, which has passed. Only supply already on order can cover this date.`);
      } else if (net === null || net.orderQuantity.isZero()) {
        gate = budgetGate(net?.quantity ?? null, product.unitPrice, budget?.available ?? null);
      } else if (product.unitPrice === null || budget === null) {
        gate = budgetGate(net.orderQuantity, product.unitPrice, budget?.available ?? null);
      } else {
        // Price ageing: the recorded catalogue price is aged from the month it
        // was last set to the delivery month at the recorded annual inflation rate.
        if (!inflation) {
          gate = flag("Price ageing needs a recorded inflation index; record one for this property before funding this line.");
        } else {
          const priceAsOf = product.updatedAt instanceof Date ? product.updatedAt : now;
          const aged = agePrice(new D(product.unitPrice), priceAsOf, day, inflation.annualRate);
          evidence.agedUnitPrice = aged.toDecimalPlaces(4).toString();
          evidence.inflationRate = inflation.annualRate.toString();
          evidence.inflationAsOfDay = isoDay(inflation.asOfDay);

          // Currency: a price in another currency is converted into the budget
          // currency at the latest recorded rate on or before today.
          let fxQuote: FxQuote | null = null;
          if (product.currency.toUpperCase() !== budget.currency.toUpperCase()) {
            fxQuote = resolveFx(fxRates, product.currency, budget.currency, todayKey);
            if (!fxQuote) gate = flag(`No recorded exchange rate from ${product.currency} to ${budget.currency}; the ${budget.currency} budget cannot price this line.`);
            else {
              evidence.fxRate = fxQuote.rate.toString();
              evidence.fxSource = fxQuote.source;
              evidence.fxAsOfDay = fxQuote.asOfDay;
              evidence.fxInverted = fxQuote.inverted;
            }
          }
          const unitInBudget = gate ? null : convertCurrency(aged, product.currency, budget.currency, fxQuote);

          // Revenue exposure: when the hotel earns in another currency, state the
          // cost in the currency it actually receives, at a recorded rate.
          if (!gate && unitInBudget !== null && revenueCurrency && revenueCurrency !== budget.currency.toUpperCase()) {
            const revenueQuote = resolveFx(fxRates, budget.currency, revenueCurrency, todayKey);
            if (!revenueQuote) gate = flag(`No recorded exchange rate from ${budget.currency} to ${revenueCurrency}; the plan cannot state this cost in the currency the hotel earns.`);
            else {
              evidence.revenueCurrency = revenueCurrency;
              evidence.fxToRevenue = revenueQuote.rate.toString();
              evidence.fxToRevenueAsOfDay = revenueQuote.asOfDay;
              const converted = convertCurrency(unitInBudget, budget.currency, revenueCurrency, revenueQuote);
              revenueCost = converted ? converted.times(net.orderQuantity).toDecimalPlaces(2, D.ROUND_CEIL).toString() : null;
              evidence.revenueCost = revenueCost;
            }
          }

          // Should-cost baseline: a price is compared with the recorded reference
          // before the plan calls it cheaper; no baseline is an incomplete claim.
          if (!gate && unitInBudget !== null) {
            const baseline = shouldCostByProduct.get(productId) ?? null;
            if (!baseline) {
              gate = flag("No should-cost baseline is recorded for this product; record one before the plan can compare this price with a reference.");
            } else {
              let baselineInBudget: Prisma.Decimal | null = baseline.currency.toUpperCase() === budget.currency.toUpperCase() ? new D(baseline.unitCost) : null;
              let baselineQuote: FxQuote | null = null;
              if (baselineInBudget === null) {
                baselineQuote = resolveFx(fxRates, baseline.currency, budget.currency, todayKey);
                if (baselineQuote) baselineInBudget = new D(baseline.unitCost).times(baselineQuote.rate);
              }
              if (baselineInBudget === null) {
                gate = flag(`No recorded exchange rate from ${baseline.currency} to ${budget.currency}; the should-cost baseline cannot be compared with this price.`);
              } else {
                evidence.shouldCost = baseline.unitCost.toString();
                evidence.shouldCostCurrency = baseline.currency;
                evidence.shouldCostAsOfDay = isoDay(baseline.asOfDay);
                if (baselineQuote) evidence.shouldCostFxRate = baselineQuote.rate.toString();
                savingsVsBaseline = baselineInBudget.minus(unitInBudget).times(net.orderQuantity).toDecimalPlaces(2, D.ROUND_CEIL).toString();
                evidence.savingsVsBaseline = savingsVsBaseline;
                evidence.baselineCurrency = budget.currency;
                gate = budgetGate(net.orderQuantity, unitInBudget, budget.available);
              }
            }
          }
        }
      }

      const resolved: Decision = gate ?? flag("Price evidence is incomplete; the line needs review.");
      if (budget && resolved.spend) budget.available = budget.available.minus(resolved.spend);
      let impact = resolved.impact;
      if (revenueCost !== null && revenueCurrency) impact += ` Cost in revenue currency (${revenueCurrency}): ${revenueCost}.`;
      if (savingsVsBaseline !== null && budget && (resolved.decision === "fund" || resolved.decision === "defer")) impact += ` Saving vs should-cost: ${savingsVsBaseline} ${budget.currency}.`;
      if (net !== null && net.expired.gt(0)) impact += ` ${net.expired.toString()} ${product.unitOfMeasure} expires before it can be consumed.`;

      rows.push({
        date, orderBy, productId, product: product.name, unit: product.unitOfMeasure,
        quantity: net?.quantity.toString() ?? null, orderQuantity: net?.orderQuantity.toString() ?? null,
        spend: resolved.spend ? resolved.spend.toString() : null,
        decision: resolved.decision, impact, evidence: { ...evidence, budgetCurrency: budget?.currency ?? null },
      });
    }
  }
  return { propertyId, property: property.name, from: dayKey(today), through: dayKey(days[6]), rows };
}
