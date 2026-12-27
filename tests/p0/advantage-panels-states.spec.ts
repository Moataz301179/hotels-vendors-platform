import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Controls 03 and 04 used to show a conclusion and nothing else: an invoice
   held forever, and an ETA comparison that always matched. A reader could not
   tell a working control from a still picture. Each panel now carries the two
   sides of its own claim, driven by a local switch over the numbers the panel
   already prints — no call, no invented figure. */
const tsx = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
const css = readFileSync("components/marketing/home-advantage-panels.module.css", "utf8");

const matching = tsx.slice(
  tsx.indexOf("function MatchingScreen"),
  tsx.indexOf("function EtaScreen"),
);
const eta = tsx.slice(tsx.indexOf("function EtaScreen"), tsx.indexOf("function FundingScreen"));

describe("control 03 — held and resolved", () => {
  it("carries both states as a real switch, not two pictures", () => {
    expect(matching).toContain("const [resolved, setResolved] = useState(false);");
    expect(matching).toContain('role="group"');
    expect(matching).toContain("aria-pressed={!resolved}");
    expect(matching).toContain("aria-pressed={resolved}");
    expect(matching).toContain("onClick={() => setResolved(true)}");
    expect(matching).toContain("onClick={() => setResolved(false)}");
  });

  it("resolves the short line to the quantity that was ordered and received", () => {
    expect(matching).toContain("qty: [row.qty[1], row.qty[1], row.qty[1]]");
    expect(matching).toContain('state: "released"');
    expect(matching).not.toContain("qty: [14");
    expect(matching).not.toContain("qty: [\"12\", \"14\"");
  });

  it("says the held amount is cleared, in both languages", () => {
    expect(tsx).toContain("Nothing is held.");
    expect(tsx).toContain("لا شيء محتجز.");
    expect(tsx).toContain("Resolved: all three lines. Nothing held.".replace("Resolved", "Released"));
  });

  it("announces the changed verdict instead of moving silently", () => {
    expect(matching).toContain('aria-live="polite"');
  });

  it("stays a front-end switch: no request, no route", () => {
    for (const forbidden of ["fetch(", "/api/", "await ", "useEffect", "setInterval"]) {
      expect(matching).not.toContain(forbidden);
      expect(eta).not.toContain(forbidden);
    }
  });
});

describe("control 04 — matched and mismatch", () => {
  it("carries both states as a real switch", () => {
    expect(eta).toContain("const [mismatch, setMismatch] = useState(false);");
    expect(eta).toContain("aria-pressed={!mismatch}");
    expect(eta).toContain("aria-pressed={mismatch}");
    expect(eta).toContain("onClick={() => setMismatch(true)}");
  });

  it("fails exactly one comparison and keeps the other two", () => {
    expect(eta).toContain("const checks = mismatch ? t.mismatchChecks : t.checks;");
    expect(eta).toContain("const fails = mismatch && index === checks.length - 1;");
    expect(tsx).toContain(
      'mismatchChecks: ["UUID matched", "Supplier tax number matched", "Buyer tax number does not match"]',
    );
    expect(tsx).toContain(
      'mismatchChecks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري غير مطابق"]',
    );
  });

  it("holds settlement on the mismatch, in both languages", () => {
    expect(tsx).toContain("Held until the buyer tax number is corrected.");
    expect(tsx).toContain("محتجز حتى يُصحَّح الرقم الضريبي للمشتري.");
    expect(tsx).toContain("Cleared for settlement");
    expect(tsx).toContain("مفرج عنها للتسوية");
  });

  it("prints no invented identifier", () => {
    for (const shape of [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i, /\b\d{3}-\d{3}-\d{3}\b/, /\b\d{9}\b/]) {
      expect(tsx).not.toMatch(shape);
    }
  });

  it("marks the failure by glyph and weight, never colour alone", () => {
    expect(eta).toContain("data-fail={fails ? \"true\" : \"false\"}");
    expect(css).toContain('.checkRow[data-fail="true"] {');
    expect(css).toContain('.cardState[data-fail="true"] {');
    expect(css).toContain("font-weight: 700;");
  });
});

describe("both switches on a phone and in RTL", () => {
  it("clears the 44px target", () => {
    const rule = css.slice(css.indexOf(".toggleBtn {"), css.indexOf(".toggleBtn[data-on=\"1\"]"));
    expect(rule).toContain("min-height: 44px");
    expect(css).toContain("flex-wrap: wrap");
  });

  it("uses palette tokens only", () => {
    const block = css.slice(css.indexOf("/* ---------- 03 / 04 state switches"));
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(block).not.toMatch(/rgba?\(/);
    expect(block).toContain("var(--card-ink)");
  });

  it("honours reduced motion", () => {
    const block = css.slice(css.indexOf("/* ---------- 03 / 04 state switches"));
    expect(block).toContain("prefers-reduced-motion: reduce");
  });
});
