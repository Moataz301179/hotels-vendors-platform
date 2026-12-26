import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* Controls 03 and 04 used to show a conclusion and nothing else: an invoice
   held forever, and an ETA comparison that always matched. They then ran both
   sides of their claim behind a local switch. The approved lean-panels pass
   (a152717f) removed the switches: each panel now prints its claim, its
   figures and its verdict directly — no call, no invented figure, and the
   failure is named in the copy rather than toggled. */
const tsx = readFileSync("components/marketing/home-advantage-panels.tsx", "utf8");
const css = readFileSync("components/marketing/home-advantage-panels.module.css", "utf8");

describe("control 03 — held and resolved", () => {
  it("prints both states of the claim in the copy, not as a switch", () => {
    expect(tsx).toContain('summary: "Released: tomatoes and mayonnaise. Held: tuna, two cans short."');
    expect(tsx).toContain('summaryResolved: "Released: all three lines. Nothing held."');
    expect(tsx).not.toContain("useState");
    expect(tsx).not.toContain("aria-pressed");
  });

  it("resolves the short line to the quantity that was ordered and received", () => {
    expect(tsx).toContain('qty: ["5", "5", "5"], state: "released"');
    expect(tsx).toContain('state: "released"');
    expect(tsx).not.toContain("qty: [14");
    expect(tsx).not.toContain("qty: [\"12\", \"14\"");
  });

  it("says the held amount is cleared, in both languages", () => {
    expect(tsx).toContain("Nothing is held.");
    expect(tsx).toContain("لا شيء محتجز.");
    expect(tsx).toContain("Released: all three lines. Nothing held.");
  });

  it("names the changed verdict in both languages instead of leaving it silent", () => {
    expect(tsx).toContain('summary: "أُفرج عن الطماطم والمايونيز. وحُجزت التونة: علبتان ناقصتان."');
    expect(tsx).not.toContain("aria-live");
  });

  it("stays front-end only: no request, no route, no effect", () => {
    for (const forbidden of ["fetch(", "/api/", "await ", "useEffect", "setInterval"]) {
      expect(tsx).not.toContain(forbidden);
    }
  });
});

describe("control 04 — matched and mismatch", () => {
  it("prints the mismatch as one failed comparison, not as a switch", () => {
    expect(tsx).toContain(
      'mismatchChecks: ["UUID matched", "Supplier tax number matched", "Buyer tax number does not match"]',
    );
    expect(tsx).toContain(
      'mismatchChecks: ["رقم UUID مطابق في ETA", "الرقم الضريبي للمورد مطابق", "الرقم الضريبي للمشتري غير مطابق"]',
    );
    expect(tsx).not.toContain("useState");
    expect(tsx).not.toContain("aria-pressed");
  });

  it("fails exactly one comparison and keeps the other two", () => {
    expect(tsx).toContain('"Buyer tax number does not match"');
    expect(tsx).toContain('"الرقم الضريبي للمشتري غير مطابق"');
    expect(tsx).not.toContain("t.mismatchChecks");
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
    expect(tsx).toContain('"Buyer tax number does not match"');
    expect(css).toContain('.checkRow[data-fail="true"] {');
    expect(css).toContain('.cardState[data-fail="true"] {');
    expect(css).toContain("font-weight: 700;");
  });
});

describe("the deck on a phone and in RTL", () => {
  it("keeps a 44px target and wraps on narrow screens", () => {
    expect(css).toContain("min-height: 44px");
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
