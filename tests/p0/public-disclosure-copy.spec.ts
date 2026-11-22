import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("public marketplace copy keeps supplier identity sealed", () => {
  const source = readFileSync(new URL("../../i18n/dictionaries.ts", import.meta.url), "utf8");

  it("does not claim that every product line reveals its supplier", () => {
    expect(source).not.toContain("Every line shows who supplies it.");
    expect(source).not.toContain("كل بند يُظهر من يوفّره");
  });

  it("states the supplier-neutral disclosure boundary in both locales", () => {
    expect(source).toContain("Supplier identity stays sealed until the authorized stage.");
    expect(source).toContain("تظل هوية المورّد مخفية حتى المرحلة المصرّح بها.");
    expect(source).toContain("Buy for the property, supplier-neutral");
    expect(source).toContain("اشترِ لفندقك، بحياد تجاه المورّد");
  });
});
