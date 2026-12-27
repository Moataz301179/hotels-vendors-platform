import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { appendAuditEntry } from "@/lib/audit/tamper-proof";
import { dayKey, findPropertyForActor, type PlanActor } from "./plan";

/**
 * Act 2 — Sense.
 *
 * The requirement plan (lib/requirements/plan.ts) reads four input tables:
 * occupancy forecasts, dated guest norms, opening stock and the period budget.
 * Until this writer existed those tables had no author, so every plan in
 * production was empty. This module is the one writer: it validates the hotel's
 * inputs, scopes them to the property the actor may reach, and records them in
 * a single transaction with an audit entry. No new planning maths lives here —
 * the plan already knows how to read these rows.
 */

const D = Prisma.Decimal;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCY = /^[A-Za-z]{3}$/;
const PLAN_DAYS = 7;
const validDay = (value: string) => !Number.isNaN(Date.parse(value + "T00:00:00.000Z"));

const currencyField = z.string().trim().regex(CURRENCY, "Currency must be a three-letter code.").transform((value) => value.toUpperCase());

export const senseInputSchema = z.object({
  month: z.string().regex(MONTH, "Month must be YYYY-MM."),
  basis: z.enum(["ROOMS", "GUESTS"]),
  /** Share of rooms occupied, 0–1. Required when basis is ROOMS. */
  occupancyRate: z.number().finite().min(0).max(1).optional(),
  /** Average guests on property per day. Required when basis is GUESTS. */
  guestsPerDay: z.number().int().min(0).max(100_000).optional(),
  /** Seasonal factor on the room-based norm; 1 is an ordinary month. */
  seasonalityFactor: z.number().finite().min(0.1).max(10).optional(),
  /** The currency the property earns in (for example USD). */
  revenueCurrency: currencyField.optional(),
  /** A recorded exchange rate: 1 fromCurrency = rate toCurrency. */
  fxRate: z.object({
    fromCurrency: currencyField,
    toCurrency: currencyField,
    rate: z.number().finite().gt(0).max(1_000_000_000),
    asOfDay: z.string().regex(DAY, "Rate date must be YYYY-MM-DD.").optional(),
    source: z.string().trim().max(160).optional(),
  }).optional(),
  /** A recorded annual inflation rate (0.143 = 14.3%) used to age prices. */
  inflation: z.object({
    annualRate: z.number().finite().min(0).max(5),
    asOfDay: z.string().regex(DAY, "Index date must be YYYY-MM-DD.").optional(),
    source: z.string().trim().max(160).optional(),
  }).optional(),
  items: z.array(z.object({
    productId: z.string().trim().min(1).max(200),
    /** Per occupied room-night (ROOMS) or per guest (GUESTS). */
    norm: z.number().finite().min(0).max(100_000),
    /** Opening stock as counted today, in the product's unit of measure. */
    openingStock: z.number().finite().min(0).max(100_000_000).optional(),
    /** Should-cost reference unit price for this product, in its own currency. */
    shouldCost: z.number().finite().min(0).max(1_000_000_000).optional(),
  })).min(1, "Add at least one product with a norm.").max(100),
  budget: z.object({
    currency: currencyField,
    available: z.number().finite().min(0).max(1_000_000_000_000),
    periodStart: z.string().regex(DAY, "Period start must be YYYY-MM-DD."),
    periodEnd: z.string().regex(DAY, "Period end must be YYYY-MM-DD."),
  }).optional(),
}).superRefine((value, context) => {
  if (value.basis === "ROOMS" && value.occupancyRate === undefined) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["occupancyRate"], message: "Occupancy rate is required when the driver is rooms." });
  }
  if (value.basis === "GUESTS" && value.guestsPerDay === undefined) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["guestsPerDay"], message: "Guests per day is required when the driver is guests." });
  }
  if (value.budget) {
    const start = new Date(value.budget.periodStart + "T00:00:00.000Z");
    const end = new Date(value.budget.periodEnd + "T00:00:00.000Z");
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["budget"], message: "Budget period dates are not valid calendar dates." });
    } else if (end < start) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["budget", "periodEnd"], message: "Period end must be on or after period start." });
    }
  }
  if (value.fxRate) {
    if (value.fxRate.fromCurrency === value.fxRate.toCurrency) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["fxRate", "toCurrency"], message: "Exchange-rate currencies must differ." });
    }
    if (value.fxRate.asOfDay && !validDay(value.fxRate.asOfDay)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["fxRate", "asOfDay"], message: "Rate date is not a valid calendar date." });
    }
  }
  if (value.inflation?.asOfDay && !validDay(value.inflation.asOfDay)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["inflation", "asOfDay"], message: "Index date is not a valid calendar date." });
  }
  const ids = value.items.map((item) => item.productId);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["items"], message: "Each product may appear once." });
  }
});

export type SenseInput = z.infer<typeof senseInputSchema>;

export class SenseError extends Error {
  constructor(public code: string, public status: number, message: string) {
    super(message);
    this.name = "SenseError";
  }
}

export type SenseProduct = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  currency: string;
};

export type PropertySenseContext = {
  propertyId: string;
  propertyName: string;
  city: string;
  roomCount: number | null;
  today: string;
  month: string;
  basis: "ROOMS" | "GUESTS";
  occupancyPercent: string;
  guestsPerDay: string;
  seasonalityFactor: string;
  revenueCurrency: string;
  fxRate: { fromCurrency: string; toCurrency: string; rate: string; asOfDay: string; source: string };
  inflation: { annualRatePercent: string; asOfDay: string; source: string };
  items: Array<{ productId: string; norm: string; openingStock: string; shouldCost: string }>;
  budget: { currency: string; available: string; periodStart: string; periodEnd: string };
  products: SenseProduct[];
};

const productSelect = { id: true, name: true, sku: true, unitOfMeasure: true, currency: true } as const;

function toProduct(row: { id: string; name: string; sku: string; unitOfMeasure: string; currency: string }): SenseProduct {
  return { id: row.id, name: row.name, sku: row.sku, unit: row.unitOfMeasure, currency: row.currency };
}

/**
 * The current inputs for the Sense screen, scoped exactly like the plan read.
 * Prefills what already exists so a second visit edits instead of duplicating.
 */
export async function propertySenseContext(actor: PlanActor, propertyId: string, now = new Date()): Promise<PropertySenseContext | null> {
  const property = await findPropertyForActor(actor, propertyId);
  if (!property) return null;

  const today = new Date(dayKey(now));
  const horizon = Array.from({ length: PLAN_DAYS }, (_, index) => new Date(today.getTime() + index * 86400000));
  const end = new Date(today.getTime() + PLAN_DAYS * 86400000);
  const month = dayKey(today).slice(0, 7);
  const year = today.getUTCFullYear();
  const monthNum = today.getUTCMonth() + 1;
  const months = [...new Set(horizon.map((day) => dayKey(day).slice(0, 7)))];
  const scope = { propertyId: property.id, tenantId: property.tenantId };

  const [forecasts, guests, stocks, budgets, catalogue, latestFx, latestInflation, shouldCosts] = await Promise.all([
    prisma.consumptionForecast.findMany({
      where: { tenantId: property.tenantId, hotelId: property.hotelId, product: { deletedAt: null },
        OR: months.map((entry) => ({ year: Number(entry.slice(0, 4)), monthNum: Number(entry.slice(5)) })) },
      select: { productId: true, month: true, occupancyRate: true, consumptionPerOccupiedRoom: true, seasonalityFactor: true },
      orderBy: [{ productId: "asc" }, { id: "asc" }],
    }),
    prisma.requirementGuestNorm.findMany({ where: { ...scope, day: { gte: today, lt: end }, product: { deletedAt: null } }, orderBy: [{ productId: "asc" }, { day: "asc" }] }),
    prisma.requirementOpeningStock.findMany({ where: { ...scope, day: today } }),
    prisma.requirementBudgetBalance.findMany({ where: { ...scope, asOfDay: today, periodStart: { lt: end }, periodEnd: { gte: today } }, orderBy: [{ periodStart: "asc" }] }),
    prisma.product.findMany({ where: { deletedAt: null, status: "ACTIVE" }, select: productSelect, orderBy: { name: "asc" }, take: 150 }),
    prisma.requirementFxRate.findFirst({ where: { ...scope, asOfDay: { lte: today } }, orderBy: [{ asOfDay: "desc" }] }),
    prisma.requirementInflationIndex.findFirst({ where: { ...scope, asOfDay: { lte: today } }, orderBy: { asOfDay: "desc" } }),
    prisma.requirementShouldCost.findMany({ where: { ...scope, asOfDay: { lte: today } }, orderBy: [{ asOfDay: "desc" }] }),
  ]);

  const referenced = [...new Set([...forecasts.map((row) => row.productId), ...guests.map((row) => row.productId), ...stocks.map((row) => row.productId)])];
  const listed = new Set(catalogue.map((product) => product.id));
  const missing = referenced.filter((id) => !listed.has(id));
  const extras = missing.length
    ? await prisma.product.findMany({ where: { id: { in: missing }, deletedAt: null }, select: productSelect })
    : [];
  const products = [...catalogue, ...extras].map(toProduct).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = new Map(products.map((product) => [product.id, product.name]));

  const monthForecasts = forecasts.filter((row) => row.month === month);
  const forecastByProduct = new Map(monthForecasts.map((row) => [row.productId, row]));
  const guestByProduct = new Map<string, { guests: number; perGuest: number; day: string }>();
  for (const row of guests) {
    const day = dayKey(row.day);
    const current = guestByProduct.get(row.productId);
    if (!current || day >= current.day) guestByProduct.set(row.productId, { guests: row.guests, perGuest: Number(row.perGuest), day });
  }
  const stockByProduct = new Map(stocks.map((row) => [row.productId, Number(row.quantity)]));
  const shouldCostByProduct = new Map<string, number>();
  for (const row of shouldCosts) if (!shouldCostByProduct.has(row.productId)) shouldCostByProduct.set(row.productId, Number(row.unitCost));

  const items = referenced.map((productId) => {
    const forecast = forecastByProduct.get(productId);
    const guest = guestByProduct.get(productId);
    return {
      productId,
      norm: guest ? String(guest.perGuest) : forecast ? String(forecast.consumptionPerOccupiedRoom) : "",
      openingStock: stockByProduct.has(productId) ? String(stockByProduct.get(productId)) : "",
      shouldCost: shouldCostByProduct.has(productId) ? String(shouldCostByProduct.get(productId)) : "",
    };
  }).sort((a, b) => (nameOf.get(a.productId) ?? a.productId).localeCompare(nameOf.get(b.productId) ?? b.productId));

  const firstForecast = monthForecasts[0] ?? forecasts[0];
  const firstGuest = guests[0];
  const budgetRow = budgets[0];
  const periodStart = `${month}-01`;
  const periodEnd = dayKey(new Date(Date.UTC(year, monthNum, 0)));

  return {
    propertyId: property.id,
    propertyName: property.name,
    city: property.city,
    roomCount: property.roomCount,
    today: dayKey(today),
    month,
    basis: guests.length > 0 ? "GUESTS" : "ROOMS",
    occupancyPercent: firstForecast ? String(Number((firstForecast.occupancyRate * 100).toFixed(2))) : "",
    guestsPerDay: firstGuest ? String(firstGuest.guests) : "",
    seasonalityFactor: firstForecast ? String(firstForecast.seasonalityFactor) : "1",
    revenueCurrency: property.revenueCurrency ?? "",
    fxRate: latestFx
      ? { fromCurrency: latestFx.fromCurrency, toCurrency: latestFx.toCurrency, rate: String(latestFx.rate), asOfDay: dayKey(latestFx.asOfDay), source: latestFx.source ?? "" }
      : { fromCurrency: "USD", toCurrency: "EGP", rate: "", asOfDay: dayKey(today), source: "" },
    inflation: latestInflation
      ? { annualRatePercent: latestInflation.annualRate.times(100).toDecimalPlaces(4).toString(), asOfDay: dayKey(latestInflation.asOfDay), source: latestInflation.source ?? "" }
      : { annualRatePercent: "", asOfDay: dayKey(today), source: "" },
    items,
    budget: budgetRow
      ? { currency: budgetRow.currency, available: String(budgetRow.available), periodStart: dayKey(budgetRow.periodStart), periodEnd: dayKey(budgetRow.periodEnd) }
      : { currency: catalogue[0]?.currency ?? "EGP", available: "", periodStart, periodEnd },
    products,
  };
}

/**
 * Record the property's planning inputs. Every row is keyed by the tenant and
 * property resolved from the session — never from the request body — so a
 * crafted payload cannot write into another hotel's plan.
 */
export async function recordPropertySense(actor: PlanActor, propertyId: string, input: SenseInput, now = new Date()) {
  const property = await findPropertyForActor(actor, propertyId);
  if (!property) throw new SenseError("PROPERTY_NOT_FOUND", 404, "Property not found.");
  if (input.basis === "ROOMS" && property.roomCount === null) {
    throw new SenseError("ROOM_COUNT_REQUIRED", 409, "This property has no room count recorded. Record guests per day instead.");
  }

  const productIds = input.items.map((item) => item.productId);
  const found = await prisma.product.findMany({ where: { id: { in: productIds }, deletedAt: null, status: "ACTIVE" }, select: { id: true, currency: true } });
  const known = new Set(found.map((product) => product.id));
  const unknown = productIds.filter((id) => !known.has(id));
  if (unknown.length > 0) throw new SenseError("PRODUCT_NOT_FOUND", 400, `Unknown or inactive product: ${unknown.join(", ")}`);
  const currencyByProduct = new Map(found.map((product) => [product.id, product.currency]));

  const year = Number(input.month.slice(0, 4));
  const monthNum = Number(input.month.slice(5, 7));
  const daysInMonth = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();
  const today = new Date(dayKey(now));
  const horizon = Array.from({ length: PLAN_DAYS }, (_, index) => new Date(today.getTime() + index * 86400000));
  const occupiedRooms = property.roomCount === null || input.occupancyRate === undefined
    ? null
    : new D(property.roomCount).times(input.occupancyRate);

  const recorded = { forecasts: 0, guestNorms: 0, openingStock: 0, budget: 0, fxRate: 0, inflation: 0, shouldCost: 0 };

  await prisma.$transaction(async (tx) => {
    if (input.revenueCurrency) {
      await tx.property.update({ where: { id: property.id }, data: { revenueCurrency: input.revenueCurrency } });
    }

    if (input.fxRate) {
      const asOfDay = input.fxRate.asOfDay ? new Date(input.fxRate.asOfDay + "T00:00:00.000Z") : today;
      const rate = new D(input.fxRate.rate).toDecimalPlaces(8);
      const { fromCurrency, toCurrency, source } = input.fxRate;
      await tx.requirementFxRate.upsert({
        where: { tenantId_propertyId_fromCurrency_toCurrency_asOfDay: { tenantId: property.tenantId, propertyId: property.id, fromCurrency, toCurrency, asOfDay } },
        update: { rate, source: source ?? null },
        create: { tenantId: property.tenantId, propertyId: property.id, fromCurrency, toCurrency, asOfDay, rate, source: source ?? null },
      });
      recorded.fxRate += 1;
    }

    if (input.inflation) {
      const asOfDay = input.inflation.asOfDay ? new Date(input.inflation.asOfDay + "T00:00:00.000Z") : today;
      const annualRate = new D(input.inflation.annualRate).toDecimalPlaces(6);
      await tx.requirementInflationIndex.upsert({
        where: { tenantId_propertyId_asOfDay: { tenantId: property.tenantId, propertyId: property.id, asOfDay } },
        update: { annualRate, source: input.inflation.source ?? null },
        create: { tenantId: property.tenantId, propertyId: property.id, asOfDay, annualRate, source: input.inflation.source ?? null },
      });
      recorded.inflation += 1;
    }

    for (const item of input.items) {
      const norm = new D(item.norm);

      if (input.basis === "ROOMS" && occupiedRooms !== null) {
        const seasonalityFactor = input.seasonalityFactor ?? 1;
        const averageDaily = occupiedRooms.times(norm).times(seasonalityFactor);
        const total = averageDaily.times(daysInMonth);
        const forecast = {
          year,
          monthNum,
          occupancyRate: input.occupancyRate!,
          seasonalityFactor,
          avgDailyConsumption: averageDaily.toNumber(),
          totalConsumption: total.toNumber(),
          monthlyForecast: total.toNumber(),
          consumptionPerRoom: norm.times(input.occupancyRate!).toNumber(),
          consumptionPerOccupiedRoom: item.norm,
          notes: `Occupancy basis: ${(input.occupancyRate! * 100).toFixed(1)}% of ${property.roomCount} rooms, ${item.norm} per occupied room-night, season factor ${seasonalityFactor}.`,
        };
        await tx.consumptionForecast.upsert({
          where: { tenantId_hotelId_productId_month: { tenantId: property.tenantId, hotelId: property.hotelId, productId: item.productId, month: input.month } },
          update: forecast,
          create: { tenantId: property.tenantId, hotelId: property.hotelId, productId: item.productId, month: input.month, ...forecast },
        });
        recorded.forecasts += 1;
      }

      if (input.basis === "GUESTS" && input.guestsPerDay !== undefined) {
        for (const day of horizon) {
          await tx.requirementGuestNorm.upsert({
            where: { tenantId_propertyId_day_productId: { tenantId: property.tenantId, propertyId: property.id, day, productId: item.productId } },
            update: { guests: input.guestsPerDay, perGuest: norm },
            create: { tenantId: property.tenantId, propertyId: property.id, day, productId: item.productId, guests: input.guestsPerDay, perGuest: norm },
          });
          recorded.guestNorms += 1;
        }
      }

      if (item.openingStock !== undefined) {
        const quantity = new D(item.openingStock);
        await tx.requirementOpeningStock.upsert({
          where: { tenantId_propertyId_day_productId: { tenantId: property.tenantId, propertyId: property.id, day: today, productId: item.productId } },
          update: { quantity },
          create: { tenantId: property.tenantId, propertyId: property.id, productId: item.productId, day: today, quantity },
        });
        recorded.openingStock += 1;
      }

      if (item.shouldCost !== undefined) {
        const unitCost = new D(item.shouldCost).toDecimalPlaces(4);
        const currency = currencyByProduct.get(item.productId) ?? "EGP";
        await tx.requirementShouldCost.upsert({
          where: { tenantId_propertyId_productId_asOfDay: { tenantId: property.tenantId, propertyId: property.id, productId: item.productId, asOfDay: today } },
          update: { unitCost, currency },
          create: { tenantId: property.tenantId, propertyId: property.id, productId: item.productId, asOfDay: today, unitCost, currency, source: "Act 2 sense input" },
        });
        recorded.shouldCost += 1;
      }
    }

    if (input.budget) {
      const periodStart = new Date(input.budget.periodStart + "T00:00:00.000Z");
      const periodEnd = new Date(input.budget.periodEnd + "T00:00:00.000Z");
      const available = new D(input.budget.available).toDecimalPlaces(2);
      await tx.requirementBudgetBalance.upsert({
        where: { tenantId_propertyId_asOfDay_periodStart_currency: { tenantId: property.tenantId, propertyId: property.id, asOfDay: today, periodStart, currency: input.budget.currency } },
        update: { periodEnd, available },
        create: { tenantId: property.tenantId, propertyId: property.id, asOfDay: today, periodStart, periodEnd, currency: input.budget.currency, available },
      });
      recorded.budget += 1;
    }

    await appendAuditEntry({
      entityName: "HOTEL",
      entityId: property.hotelId,
      actionType: "UPDATED",
      tenantId: property.tenantId,
      actorId: actor.id ?? null,
      actorRole: actor.platformRole,
      changes: {
        kind: "REQUIREMENT_SENSE",
        propertyId: property.id,
        month: input.month,
        basis: input.basis,
        occupancyRate: input.basis === "ROOMS" ? input.occupancyRate ?? null : null,
        guestsPerDay: input.basis === "GUESTS" ? input.guestsPerDay ?? null : null,
        productIds,
        budget: input.budget ?? null,
        revenueCurrency: input.revenueCurrency ?? null,
        fxRate: input.fxRate ?? null,
        inflation: input.inflation ?? null,
        shouldCosts: input.items.filter((item) => item.shouldCost !== undefined).map((item) => ({ productId: item.productId, shouldCost: item.shouldCost })),
        recorded,
      },
    }, tx);
  }, { isolationLevel: "RepeatableRead" });

  return { propertyId: property.id, month: input.month, basis: input.basis, recorded };
}
