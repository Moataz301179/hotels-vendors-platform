import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const about = readFileSync("components/marketing/pain-led/content.ts", "utf8");
const ui = readFileSync("lib/i18n/translations/ui.ts", "utf8");
const values = (key: string) => [...ui.matchAll(new RegExp(`"${key}":\\s*"([^"]+)"`, "g"))].map((m) => m[1]);
const keys = ["about.founder.eyebrow", "about.founder.title", "about.founder.experience", "about.founder.origin", "about.founder.today"];
const publicText = [...keys.flatMap(values)].join("\n");

describe("About founder milestone", () => {
  it("renders the keyed founder section in English and Arabic", () => {
    for (const k of keys) {
      expect(about).toContain(`t("${k}")`);
      expect(values(k)).toHaveLength(2); // EN + AR
    }
    expect(/[\u0600-\u06FF]/.test(values("about.founder.origin")[1])).toBe(true);
  });

  it("names only the four approved firms and the approved origin", () => {
    const en = values("about.founder.experience")[0];
    for (const firm of ["Emaar", "Deloitte", "EY", "KPMG"]) expect(en).toContain(firm);
    const origin = values("about.founder.origin")[0];
    expect(origin).toContain("2022");
    expect(origin).toContain("Hurghada");
    expect(origin).toMatch(/supplier cash flow/);
    expect(origin).toMatch(/inventory control/);
  });

  it("keeps out skipped names, private deal detail, and unsupported claims", () => {
    expect(`${about}\n${publicText}`).not.toMatch(/Al Manna|Al Manaa|MozixWatt|MoziXwatt|Better Homes/i);
    expect(publicText).not.toMatch(/factoring|forex/i);
    expect(publicText).not.toMatch(/licensed funder|licensed partner|regulated by/i);
      expect(publicText).not.toMatch(/HotelsVendors (provides|offers) (credit|a credit facility|financing)/i);
  });
});
