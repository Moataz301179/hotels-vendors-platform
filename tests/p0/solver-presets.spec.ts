import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SOLVER_DEMO_RUN } from "../../components/marketing/solver-demo-run";

/* The presets are three starting points over the recorded engine run, not
   three fabricated scenarios. They may change quantities and nothing else:
   every price and every award still comes from the run the page cites, and
   every preset must land on a plan whose lines all clear their minimum. */
const tsx = readFileSync("components/marketing/home-solver-motion.tsx", "utf8");
const css = readFileSync("components/marketing/home-solver-motion.module.css", "utf8");

const lines = SOLVER_DEMO_RUN.allocation.map((line) => {
  const request = SOLVER_DEMO_RUN.request.find((item) => item.sku === line.sku);
  return {
    sku: line.sku,
    qty: line.qty,
    parMin: request?.parMin ?? 1,
    unit: Number(line.unit_price_egp),
  };
});

const isFood = (sku: string) => sku.startsWith("FNB-");
const preset = {
  weekly: Object.fromEntries(lines.map((l) => [l.sku, isFood(l.sku) ? l.qty : l.parMin])),
  linen: Object.fromEntries(lines.map((l) => [l.sku, isFood(l.sku) ? l.parMin : l.qty])),
  banquet: Object.fromEntries(lines.map((l) => [l.sku, isFood(l.sku) ? Math.round(l.qty * 1.5) : l.qty])),
} as Record<string, Record<string, number>>;

describe("solver presets", () => {
  it("ships the three presets the owner asked for, in both languages", () => {
    for (const label of ["Weekly F&B restock", "Housekeeping linen order", "Banquet surge"]) {
      expect(tsx).toContain(label);
    }
    expect(tsx).toContain("تعبئة أسبوعية للأغذية والمشروبات");
    expect(tsx).toContain("طلب بياضات التدبير المنزلي");
    expect(tsx).toContain("ذروة حفل كبير");
  });

  it("changes quantities only, never a price or an award", () => {
    const start = tsx.indexOf("const PRESET_QUANTITIES");
    const block = tsx.slice(start, tsx.indexOf("const PRESET_IDS", start));
    expect(block.length).toBeGreaterThan(200);
    for (const forbidden of ["unit_price", "supplier_ref", "supplier:", "unit:", "budget"]) {
      expect(block).not.toContain(forbidden);
    }
    expect(block).toContain("qty0");
    expect(block).toContain("parMin");
    expect(tsx).toContain("SOLVER_DEMO_RUN");
  });

  it("keeps every preset line at or above its stock minimum", () => {
    for (const [id, quantities] of Object.entries(preset)) {
      for (const line of lines) {
        const qty = quantities[line.sku];
        expect(qty, `${id} ${line.sku}`).toBeGreaterThanOrEqual(line.parMin);
      }
    }
  });

  it("lets one preset show the budget check firing instead of hiding it", () => {
    const budget = Number(SOLVER_DEMO_RUN.objectiveEgp);
    const totals = Object.entries(preset).map(([id, quantities]) => ({
      id,
      total: lines.reduce((sum, line) => sum + quantities[line.sku] * line.unit, 0),
    }));
    expect(totals.filter((t) => t.total <= budget).length).toBeGreaterThanOrEqual(2);
    expect(totals.some((t) => t.total > budget)).toBe(true);
  });

  it("states in the page that a preset moves quantities only", () => {
    expect(tsx).toContain("A preset changes quantities only.");
    expect(tsx).toContain("الإعداد المسبق يغيّر الكميات فقط.");
  });
});

describe("solver on a phone", () => {
  const phone = css.slice(css.indexOf("/* Phone layout (owner round"));

  it("gives the stepper full 44px targets", () => {
    expect(phone).toContain(".stepper button { width: 44px; min-height: 44px;");
    expect(phone).toContain(".stepper input { width: 56px; min-height: 44px;");
    expect(css).not.toContain("min-height: 32px");
    expect(css).not.toContain("height: 40px");
  });

  it("stops the plan scrolling inside the page", () => {
    expect(phone).toContain(".rows { height: auto; overflow: visible; }");
    expect(css).not.toContain("height: 328px");
  });

  it("keeps the stock-minimum warning on the card and names the supplier", () => {
    expect(phone).toContain('.board[data-stage="2"] .cellStatus,');
    expect(phone).toContain('.cellStatus[data-ok="0"] { padding: 6px 10px; }');
    expect(phone).toContain(".supplierLabel { display: inline;");
    expect(phone).toContain(".cellItem {");
    expect(phone).toContain("white-space: normal;");
  });

  it("lays the two numeric fields out in one row, not a ragged column", () => {
    expect(phone).toContain(".controls { display: grid; grid-template-columns: 1fr 1fr;");
    expect(phone).toContain(".field input { width: 100%; }");
  });
});
