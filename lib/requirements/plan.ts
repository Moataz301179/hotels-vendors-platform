import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { managedHotelTenants } from "@/lib/admin/managed-hotel-tenants";
import { budgetGate, requirement } from "./engine";

export type PlanActor = { platformRole: string; tenantId: string; hotelId?: string | null; id?: string };
const D = Prisma.Decimal;
export const dayKey = (day: Date) => day.toISOString().slice(0, 10);

/**
 * The one property-scope rule shared by the reader (plan) and the writer
 * (sense): a HOTEL actor reaches only properties in its tenant and, when bound
 * to a hotel, only that hotel; an ADMIN reaches only managed hotel tenants.
 */
export async function findPropertyForActor(actor: PlanActor, propertyId: string) {
  const managed = actor.platformRole === "ADMIN" ? await managedHotelTenants(actor.tenantId) : null;
  if (actor.platformRole !== "HOTEL" && !managed) return null;
  return prisma.property.findFirst({
    where: { id: propertyId, deletedAt: null, tenantId: managed ? { in: managed.map(t => t.id) } : actor.tenantId,
      ...(actor.platformRole === "HOTEL" && actor.hotelId ? { hotelId: actor.hotelId } : {}) },
    select: { id: true, name: true, hotelId: true, tenantId: true, roomCount: true, city: true },
  });
}

export async function propertiesForActor(actor: PlanActor) {
  const managed = actor.platformRole === "ADMIN" ? await managedHotelTenants(actor.tenantId) : null;
  if (actor.platformRole !== "HOTEL" && !managed) return [];
  return prisma.property.findMany({
    where: { deletedAt: null, tenantId: managed ? { in: managed.map(t => t.id) } : actor.tenantId,
      ...(actor.platformRole === "HOTEL" && actor.hotelId ? { hotelId: actor.hotelId } : {}) },
    select: { id: true, name: true, city: true, roomCount: true },
    orderBy: { name: "asc" }, take: 200,
  });
}

export async function propertyPlan(actor: PlanActor, propertyId: string, now = new Date()) {
  const property = await findPropertyForActor(actor, propertyId);
  if (!property) return null;
  const today = new Date(dayKey(now));
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getTime() + i * 86400000));
  const end = new Date(today.getTime() + 7 * 86400000);
  const scope = { propertyId, tenantId: property.tenantId };
  const months = [...new Set(days.map(d => dayKey(d).slice(0, 7)))];
  const productFields = { name: true, unitOfMeasure: true, unitPrice: true, currency: true } as const;
  const [forecasts, stocks, guests, budgets, deliveries] = await prisma.$transaction([
    prisma.consumptionForecast.findMany({ where: { tenantId: property.tenantId, hotelId: property.hotelId,
      product: { deletedAt: null }, OR: months.map(m => ({ year: Number(m.slice(0, 4)), monthNum: Number(m.slice(5)) })) },
      include: { product: { select: productFields } },
      orderBy: [{ productId: "asc" }, { id: "asc" }] }),
    prisma.requirementOpeningStock.findMany({ where: { ...scope, day: today } }),
    prisma.requirementGuestNorm.findMany({ where: { ...scope, day: { gte: today, lt: end }, product: { deletedAt: null } }, include: { product: { select: productFields } } }),
    prisma.requirementBudgetBalance.findMany({ where: { ...scope, asOfDay: today, periodStart: { lt: end }, periodEnd: { gte: today } } }),
    prisma.orderItem.findMany({ where: { deletedAt: null, order: { ...scope, hotelId: property.hotelId, deletedAt: null,
      status: { in: ["CONFIRMED", "IN_TRANSIT"] }, OR: [{ estimatedDelivery: { gte: today, lt: end } },
        { estimatedDelivery: null, deliveryDate: { gte: today, lt: end } }] } },
      select: { id: true, productId: true, quantity: true, receivedQuantity: true, order: { select: { estimatedDelivery: true, deliveryDate: true } } } }),
  ], { isolationLevel: "RepeatableRead" });
  const balances = new Map(stocks.map(s => [s.productId, s.quantity]));
  const products = new Map([...forecasts, ...guests].map(row => [row.productId, row.product]));
  const ids = [...products.keys()].sort();
  const rows = [];
  for (const day of days) {
    const date = dayKey(day);
    for (const productId of ids) {
      const product = products.get(productId)!;
      const monthly = forecasts.filter(f => f.productId === productId && f.year === day.getUTCFullYear() && f.monthNum === day.getUTCMonth() + 1);
      const forecast = monthly.length === 1 ? monthly[0] : null;
      const guest = guests.find(g => g.productId === productId && dayKey(g.day) === date);
      const driver = guest ? { guests: guest.guests, perGuest: guest.perGuest } :
        forecast && property.roomCount !== null && forecast.occupancyRate >= 0 && forecast.occupancyRate <= 1 ?
          { occupiedRooms: new D(property.roomCount).times(forecast.occupancyRate), perRoom: forecast.consumptionPerOccupiedRoom } : null;
      const arriving = deliveries.filter(i => i.productId === productId && dayKey((i.order.estimatedDelivery ?? i.order.deliveryDate)!) === date);
      const incoming = arriving.reduce((sum, i) => sum + Math.max(0, i.quantity - (i.receivedQuantity ?? 0)), 0);
      const stock = balances.get(productId);
      const net = driver && stock ? requirement(driver, stock, incoming) : null;
      if (net) balances.set(productId, net.carry);
      else balances.delete(productId);
      const periods = budgets.filter(b => b.currency === product.currency && b.periodStart <= day && b.periodEnd >= day);
      const budget = periods.length === 1 ? periods[0] : null;
      const gate = budgetGate(net?.quantity ?? null, product.unitPrice, budget?.available ?? null);
      if (budget && gate.spend) budget.available = budget.available.minus(gate.spend);
      rows.push({ date, productId, product: product.name, unit: product.unitOfMeasure, quantity: net?.quantity.toString() ?? null,
        decision: gate.decision, impact: gate.impact, evidence: { forecastId: forecast?.id ?? null, openingStockDay: stock ? dayKey(today) : null,
          guestNormDay: guest ? date : null, budgetPeriodStart: budget ? dayKey(budget.periodStart) : null, deliveryItemIds: arriving.map(i => i.id) } });
    }
  }
  return { propertyId, property: property.name, from: dayKey(today), through: dayKey(days[6]), rows };
}
