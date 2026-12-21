import { describe, expect, it } from "vitest";
import { classifyColdChainTemperature } from "@/lib/logistics/temperature-control";
import { validateReceipt } from "@/lib/logistics/grn-acceptance";

const item = { id: "line-1", productId: "p1", quantity: 10, temperatureReq: "2-8C" };

describe("cold-chain temperature control", () => {
  it("classifies the recorded bands exactly", () => {
    expect(classifyColdChainTemperature(2.0)).toBe("GREEN");
    expect(classifyColdChainTemperature(4.0)).toBe("GREEN");
    expect(classifyColdChainTemperature(4.1)).toBe("HOLD");
    expect(classifyColdChainTemperature(6.0)).toBe("HOLD");
    expect(classifyColdChainTemperature(6.1)).toBe("REJECT");
    expect(classifyColdChainTemperature(1.9)).toBe("REJECT");
    expect(classifyColdChainTemperature(-18)).toBe("REJECT");
  });

  it("rejects units above 6.0C even when a product range would allow them", () => {
    const result = validateReceipt([item], {}, [{
      orderItemId: "line-1",
      receivedQuantity: 10,
      acceptedQuantity: 10,
      temperatureC: 6.1,
    }]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/cold-chain limit/);
  });

  it("holds 4.1-6.0C unless a condition note records the decision", () => {
    const blocked = validateReceipt([item], {}, [{
      orderItemId: "line-1",
      receivedQuantity: 10,
      acceptedQuantity: 10,
      temperatureC: 5.0,
    }]);
    expect(blocked.ok).toBe(false);

    const allowed = validateReceipt([item], {}, [{
      orderItemId: "line-1",
      receivedQuantity: 10,
      acceptedQuantity: 10,
      temperatureC: 5.0,
      conditionNotes: "Probe re-checked; accepted with funder notified.",
    }]);
    expect(allowed.ok).toBe(true);
  });

  it("accepts a reading inside the green band with no note", () => {
    const result = validateReceipt([item], {}, [{
      orderItemId: "line-1",
      receivedQuantity: 10,
      acceptedQuantity: 10,
      temperatureC: 3.5,
    }]);
    expect(result.ok).toBe(true);
  });
});
