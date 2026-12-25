import { describe, expect, it } from "vitest";
import { hrefForNotification } from "./notificationLinks";

describe("notification deep links", () => {
  it("opens the order for a persisted ORDER target in an order-capable workspace", () => {
    expect(hrefForNotification({ targetType: "ORDER", targetId: "o1" }, "hotel")).toBe("/order/o1");
    expect(hrefForNotification({ targetType: "order", targetId: "o1" }, "supplier")).toBe("/order/o1");
    expect(hrefForNotification({ targetType: "ORDER", targetId: "o1" }, "carrier-code")).toBe("/order/o1");
  });

  it("routes an RFQ target to quote comparison for hotels and to the inbox for suppliers", () => {
    expect(hrefForNotification({ targetType: "RFQ", targetId: "r 1" }, "hotel")).toBe("/quotes?rfqId=r%201");
    expect(hrefForNotification({ targetType: "RFQ", targetId: "r1" }, "supplier")).toBe("/respond/r1");
  });

  it("never guesses a destination from a missing or unknown target", () => {
    expect(hrefForNotification({}, "hotel")).toBeNull();
    expect(hrefForNotification({ targetType: "ORDER", targetId: null }, "hotel")).toBeNull();
    expect(hrefForNotification({ targetType: "INVOICE", targetId: "i1" }, "hotel")).toBeNull();
    expect(hrefForNotification({ targetType: "ORDER", targetId: "o1" }, "desk")).toBeNull();
  });
});
