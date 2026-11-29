import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  recordWastageEvent,
  summarizeWastage,
  wastageByProduct,
  type WastageEvent,
} from "@/lib/procurement/wastage";
import { projectDemand, projectDemandForProduct } from "@/lib/procurement/demand-forecast";
import * as autopilot from "@/lib/procurement/autopilot";
import { buildInventoryView } from "@/lib/procurement/inventory-view";
import { InventoryViewPanel } from "@/components/v2/inventory-view";
import type { ProductMeta } from "@/lib/procurement/par-levels";

const TODAY = new Date(Date.UTC(2026, 10, 17));
const DAY_MS = 86_400_000;
const daysAgo = (days: number) => new Date(TODAY.getTime() - days * DAY_MS);

const product = (overrides: Partial<ProductMeta> = {}): ProductMeta => ({
  id: "p1",
  name: "Bath towel 70x140",
  sku: "HV-T1",
  category: "GUEST_SUPPLIES",
  unitOfMeasure: "piece",
  reorderQty: 50,
  images: [],
  ...overrides,
});

const event = (
  overrides: Partial<WastageEvent> = {},
): WastageEvent => ({
  id: "w1",
  tenantId: "tenant-1",
  productId: "p1",
  quantity: 10,
  reason: "SPOILAGE",
  occurredAt: daysAgo(20),
  ...overrides,
});

const deliveries = [
  { productId: "p1", quantity: 100, occurredAt: daysAgo(30) },
  { productId: "p1", quantity: 100, occurredAt: daysAgo(15) },
];
// par-levels names the same physical event `deliveredAt`; the forecast calls it `occurredAt`.
const parDeliveries = deliveries.map(({ occurredAt, ...rest }) => ({ ...rest, deliveredAt: occurredAt }));

describe("Stream B — wastage capture", () => {
  it("records an event immutably with a generated id and summarizes by product and reason", () => {
    const initial: WastageEvent[] = [];
    const withFirst = recordWastageEvent(initial, {
      tenantId: "tenant-1",
      productId: "p1",
      quantity: 10,
      reason: "SPOILAGE",
      occurredAt: daysAgo(20),
    });
    const withSecond = recordWastageEvent(withFirst, {
      tenantId: "tenant-1",
      productId: "p1",
      quantity: 4,
      reason: "DAMAGE",
      occurredAt: daysAgo(10),
    });

    expect(initial).toHaveLength(0);
    expect(withFirst[0].id).toBe("wastage-1");
    expect(withSecond).toHaveLength(2);
    expect(summarizeWastage(withSecond)).toEqual([
      {
        productId: "p1",
        reason: "DAMAGE",
        totalQuantity: 4,
        eventCount: 1,
        lastOccurredAt: daysAgo(10),
      },
      {
        productId: "p1",
        reason: "SPOILAGE",
        totalQuantity: 10,
        eventCount: 1,
        lastOccurredAt: daysAgo(20),
      },
    ]);
    expect(wastageByProduct(withSecond)[0]).toMatchObject({
      productId: "p1",
      totalQuantity: 14,
      eventCount: 2,
      reasons: ["DAMAGE", "SPOILAGE"],
    });
  });

  it("returns an empty summary for empty history and rejects unclear facts", () => {
    expect(summarizeWastage([])).toEqual([]);
    expect(() => recordWastageEvent([], {
      tenantId: "tenant-1",
      productId: "p1",
      quantity: 0,
      reason: "SPOILAGE",
      occurredAt: daysAgo(1),
    })).toThrow(/positive/i);
    expect(() => recordWastageEvent([], {
      tenantId: "tenant-1",
      productId: "p1",
      quantity: 1,
      reason: "UNKNOWN" as WastageEvent["reason"],
      occurredAt: daysAgo(1),
    })).toThrow(/reason/i);
    expect(() => recordWastageEvent([], {
      tenantId: "tenant-1",
      productId: "p1",
      quantity: 1,
      reason: "SPOILAGE",
      occurredAt: new Date("invalid"),
    })).toThrow(/date/i);
  });
});

describe("Stream B — demand forecast", () => {
  it("returns low confidence with no number when history is too thin", () => {
    const result = projectDemandForProduct("p1", {
      deliveries: [{ productId: "p1", quantity: 100, occurredAt: daysAgo(10) }],
      today: TODAY,
    });
    expect(result).toMatchObject({
      confidence: "LOW",
      dailyDemand: null,
      observationCount: 1,
    });
    expect(result.basis).toContain("No daily rate projected");
  });

  it("returns low confidence rather than a guess for a zero-day window", () => {
    const result = projectDemandForProduct("p1", {
      deliveries: [
        { productId: "p1", quantity: 100, occurredAt: daysAgo(1) },
        { productId: "p1", quantity: 100, occurredAt: daysAgo(1) },
      ],
      today: TODAY,
    });
    expect(result.dailyDemand).toBeNull();
    expect(result.confidence).toBe("LOW");
    expect(result.basis).toContain("zero-day window");
  });

  it("projects demand from deliveries plus wastage and states the basis", () => {
    const [result] = projectDemand({
      deliveries,
      wastage: [event({ quantity: 10, occurredAt: daysAgo(20) })],
      today: TODAY,
    });
    // 100 + 100 delivered + 10 wasted over the 15-day observed span = 14/day.
    expect(result).toMatchObject({
      productId: "p1",
      dailyDemand: 14,
      confidence: "HIGH",
      observationCount: 3,
      deliveryCount: 2,
      wastageCount: 1,
      totalQuantityObserved: 210,
      windowDays: 15,
    });
    expect(result.basis).toContain("2 delivery and 1 wastage observation(s) over 15 day(s)");
    expect(result.basis).toContain("210 units / 15 days = 14 units/day");
  });

  it("ignores future-dated records instead of treating them as history", () => {
    const result = projectDemandForProduct("p1", {
      deliveries: [
        { productId: "p1", quantity: 100, occurredAt: daysAgo(10) },
        { productId: "p1", quantity: 999, occurredAt: new Date(TODAY.getTime() + DAY_MS) },
      ],
      today: TODAY,
    });
    expect(result).toMatchObject({ observationCount: 1, dailyDemand: null, confidence: "LOW" });
  });

  it("keeps one honest row per product, including products with no history", () => {
    const results = projectDemand({
      productIds: ["p2"],
      deliveries,
      today: TODAY,
    });
    expect(results.map((row) => row.productId)).toEqual(["p1", "p2"]);
    expect(results[1]).toMatchObject({ dailyDemand: null, confidence: "LOW" });
  });
});

describe("Stream B — drafts-only autopilot", () => {
  const products = new Map<string, ProductMeta>([["p1", product()]]);

  it("builds a draft with one explained line per par-level suggestion", () => {
    const draft = autopilot.buildPurchaseOrderDraft({
      id: "draft-1",
      tenantId: "tenant-1",
      hotelId: "hotel-1",
      deliveries: parDeliveries,
      wastage: [event({ quantity: 10, occurredAt: daysAgo(20) })],
      products,
      today: TODAY,
    });

    expect(draft).toMatchObject({
      status: "DRAFT",
      requiresHumanApproval: true,
      source: "PAR_LEVEL_SUGGESTIONS",
      tenantId: "tenant-1",
      hotelId: "hotel-1",
    });
    expect(draft?.lines).toHaveLength(1);
    expect(draft?.lines[0]).toMatchObject({ quantity: 110, sku: "HV-T1" });
    expect(draft?.lines[0].basis).toContain("2 deliveries");
    expect(draft?.lines[0].basis).toContain("Demand 14/day");
    expect(draft?.lines[0].basis).toContain("10 piece(s) wasted across 1 recorded event(s)");
    expect(draft?.approvalNotice).toMatch(/human must approve/i);
  });

  it("returns no draft and exposes no order-mutation function when nothing is due", () => {
    const draft = autopilot.buildPurchaseOrderDraft({
      id: "draft-empty",
      tenantId: "tenant-1",
      deliveries: [{ productId: "p1", quantity: 100, deliveredAt: daysAgo(2) }],
      products,
      today: TODAY,
    });
    expect(draft).toBeNull();

    const mutationExports = Object.keys(autopilot).filter((name) =>
      /(approve|submit|createorder|placeorder|confirmorder)/i.test(name),
    );
    expect(mutationExports).toEqual([]);
    expect(autopilot.buildPurchaseOrderDrafts([])).toEqual([]);
  });
});

describe("Stream B — inventory view", () => {
  it("says plainly when there is no data instead of rendering placeholder rows", () => {
    const view = buildInventoryView([], []);
    expect(view).toEqual({
      rows: [],
      message: "No inventory data has been recorded yet.",
    });
    const html = renderToStaticMarkup(createElement(InventoryViewPanel, { view }));
    expect(html).toContain("No inventory data has been recorded yet.");
    expect(html).not.toContain("<table");
  });

  it("shows on-hand, reorder point and projected days of cover from the forecast", () => {
    const [forecast] = projectDemand({
      deliveries,
      wastage: [event({ quantity: 10, occurredAt: daysAgo(20) })],
      today: TODAY,
    });
    const view = buildInventoryView(
      [{ id: "p1", sku: "HV-T1", name: "Bath towel", unitOfMeasure: "piece", onHand: 28, reorderPoint: 30 }],
      [forecast],
    );
    expect(view.rows[0]).toMatchObject({
      projectedDaysOfCover: 2,
      needsReorder: true,
      confidence: "HIGH",
    });
    expect(view.rows[0].coverBasis).toContain("28 piece(s) on hand / 14 piece(s) per day");

    const html = renderToStaticMarkup(createElement(InventoryViewPanel, { view }));
    expect(html).toContain("Bath towel");
    expect(html).toContain("2 days");
    expect(html).toContain("At or below reorder point");
  });

  it("reports cover as unavailable rather than zero when demand history is missing", () => {
    const view = buildInventoryView(
      [{ id: "p1", sku: "HV-T1", name: "Bath towel", unitOfMeasure: "piece", onHand: 28, reorderPoint: 30 }],
      [],
    );
    expect(view.rows[0].projectedDaysOfCover).toBeNull();
    expect(view.message).toContain("Projected days of cover is not available");
    const html = renderToStaticMarkup(createElement(InventoryViewPanel, { view }));
    expect(html).toContain("Not available");
    expect(html).not.toContain("0 days");
  });

  it("keeps the Light Atelier palette free of blue and indigo", () => {
    const css = readFileSync(resolve(process.cwd(), "components/v2/inventory-view.module.css"), "utf8");
    expect(css).toMatch(/#262027/);
    expect(css).not.toMatch(/indigo|blue/i);
  });
});
