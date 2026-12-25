import { describe, expect, it } from "vitest";
import { addLine, rfqIdempotencyKey, type CartLine } from "../screens/cart-model";
import { recordedQuoteSpan, recordedTotalCost } from "../intelligence/quotes";
import { receivingTabs } from "../navigation/receiving-tabs";
import { hrefForProposal, hrefForTask } from "../navigation/openWork";
import type { PhoneProposal, PhoneTask } from "../api/hovin";

const T0 = 1700000000000;

function staged(productId: string, quantity: number, stagedAt = T0): CartLine {
  return { productId, name: `Item ${productId}`, quantity, unit: "kg", stagedAt };
}

describe("procurement journey contract (pure modules only — not a staging run)", () => {
  it("hotel workspace exposes the receiving sequence in procurement order", () => {
    const tabs = receivingTabs({ workspace: "hotel", canAlert: true, unread: 3 });
    expect(tabs.filter((tab) => tab.visible).map((tab) => tab.name)).toEqual([
      "index",
      "cart",
      "orders",
      "alerts",
      "handoff",
    ]);
    expect(tabs.find((tab) => tab.name === "alerts")?.badge).toBe("3");
  });

  it("supplier and carrier workspaces never expose hotel-only staging or handoff", () => {
    const supplier = receivingTabs({ workspace: "supplier", canAlert: false, unread: 0 }).filter((tab) => tab.visible);
    const carrier = receivingTabs({ workspace: "carrier-code", canAlert: true, unread: 0 }).filter((tab) => tab.visible);
    expect(supplier.map((tab) => tab.name)).toEqual(["work", "orders"]);
    expect(carrier.map((tab) => tab.name)).toEqual(["orders", "alerts"]);
  });

  it("a staged line keeps one RFQ idempotency key across a lost-response retry", () => {
    const lines = addLine([], staged("rice", 4));
    const firstAttempt = rfqIdempotencyKey(lines[0].productId, lines[0].quantity, lines[0].stagedAt);
    const retryAfterLostResponse = rfqIdempotencyKey(lines[0].productId, lines[0].quantity, lines[0].stagedAt);
    expect(retryAfterLostResponse).toBe(firstAttempt);
  });

  it("re-staging the same product at a new time starts a new RFQ intent", () => {
    const first = addLine([], staged("rice", 4, T0));
    const merged = addLine(first, staged("rice", 2, T0 + 1000));
    const firstKey = rfqIdempotencyKey("rice", 4, T0);
    const mergedKey = rfqIdempotencyKey(merged[0].productId, merged[0].quantity, merged[0].stagedAt);
    expect(merged[0].quantity).toBe(6);
    expect(mergedKey).not.toBe(firstKey);
  });

  it("quote comparison keeps every recorded fact and never derives a missing total", () => {
    const quotes = [
      { reference: "Comparable offer 01", unitPrice: 86, currency: "EGP", totalCost: 3479, totalCostState: "KNOWN" as const },
      { reference: "Comparable offer 02", unitPrice: 94, currency: "EGP", totalCost: null, totalCostState: "INCOMPLETE" as const },
    ];
    expect(recordedTotalCost(quotes[0])).toBe(3479);
    expect(recordedTotalCost(quotes[1])).toBeNull();
    expect(recordedQuoteSpan(quotes)).toMatchObject({ count: 2, low: { reference: "Comparable offer 01" }, high: { reference: "Comparable offer 02" } });
  });

  it("proposal and task links reach every implemented stage and nothing else", () => {
    const proposal = (action: PhoneProposal["action"], targetId?: string) => hrefForProposal({ action, targetId } as PhoneProposal);
    expect(proposal("receive", "o1")).toBe("/receive/o1");
    expect(proposal("confirm-code", "o1")).toBe("/order/o1");
    expect(proposal("track", "o1")).toBe("/order/o1");
    expect(proposal("respond", "r1")).toBe("/respond/r1");
    expect(proposal("compare")).toBe("/quotes");
    expect(proposal("request")).toBe("/catalog");
    expect(proposal("desk")).toBe("/desk");
    expect(proposal("wait")).toBeNull();

    const task = (module: PhoneTask["module"], targetId = "t1") => hrefForTask({ module, targetId } as PhoneTask);
    expect(task("receive")).toBe("/receive/t1");
    expect(task("quotes")).toBe("/quotes");
    expect(task("respond")).toBe("/respond/t1");
    expect(task("tracking")).toBe("/order/t1");
    expect(task("code")).toBe("/order/t1");
    expect(task("fulfill")).toBe("/order/t1");
    expect(task("unknown" as PhoneTask["module"])).toBeNull();
  });

  it("holds invoice validation, funder decision and settlement off the mobile route map", () => {
    // These stages have no governed mobile destination. A link must never be invented.
    const everyProposal = ["receive", "confirm-code", "track", "respond", "compare", "request", "desk", "wait"] as PhoneProposal["action"][];
    const everyTask = ["receive", "quotes", "respond", "tracking", "code", "fulfill"] as PhoneTask["module"][];
    const routes = [
      ...everyProposal.map((action) => hrefForProposal({ action, targetId: "x" } as PhoneProposal)),
      ...everyTask.map((module) => hrefForTask({ module, targetId: "x" } as PhoneTask)),
    ].filter((route): route is string => Boolean(route));
    expect(routes.some((route) => /invoice|fund|settle|audit/i.test(route))).toBe(false);
  });
});
