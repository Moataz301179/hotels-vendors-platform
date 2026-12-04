import { describe, expect, it } from "vitest";
import { translateUiKey } from "@/lib/i18n/translations/ui";

describe("translateUiKey interpolation", () => {
  it("inserts values literally, including dollar replacement sequences", () => {
    expect(translateUiKey("en", "basket.quantityFor", { name: "Plate $& 24cm $1 $$" })).toBe("Quantity for Plate $& 24cm $1 $$");
    expect(translateUiKey("ar", "basket.quantityFor", { name: "$&" })).toContain("$&");
  });

  it("does not re-interpolate placeholders that appear inside a value", () => {
    expect(translateUiKey("en", "dash.moreItems", { n: "{{n}}" })).toBe("{{n}} more");
  });

  it("keeps unknown placeholders and numeric values intact", () => {
    expect(translateUiKey("en", "dash.etaInSubmission", { n: 3 })).toBe("3 in submission");
    expect(translateUiKey("en", "dash.etaInSubmission", {})).toBe("{{n}} in submission");
  });
});
