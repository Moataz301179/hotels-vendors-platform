import { describe, expect, it } from "vitest";
import { parseHistoryRows, type ImportRow } from "@/lib/onboarding/history-import";

const rows: ImportRow[] = [
  { date: "2026-08-12", supplier: "Delta Linen", item: "Bath towel 70x140", quantity: 100, unit: "piece", unitPrice: 180 },
  { date: "2026-09-10", supplier: "Delta Linen", item: "Bath towel 70x140", quantity: 120, unit: "piece", unitPrice: 185 },
  { date: "10/10/2026", supplier: "Delta Linen", item: "Hand towel", quantity: 200, unit: "piece", unitPrice: 95 },
  { date: "2026-09-15", supplier: "Nile Detergents", item: "Laundry detergent 20kg", quantity: 10, unit: "drum", unitPrice: 1450 },
  { date: "2026-10-20", supplier: "Nile Detergents", item: "Laundry detergent 20kg", quantity: 12, unit: "drum", unitPrice: 1500 },
];

describe("purchase-history importer", () => {
  it("builds suppliers, latest prices, repeat basket and monthly spend", () => {
    const preview = parseHistoryRows(rows);
    expect(preview.totals.accepted).toBe(5);
    expect(preview.totals.suppliers).toBe(2);
    expect(preview.suppliers[0].name).toBe("Delta Linen");
    expect(preview.suppliers[0].items).toBe(2);

    const towelPrice = preview.latestPrices.find((price) => price.item === "Bath towel 70x140");
    expect(towelPrice?.unitPrice).toBe(185); // latest, not the first
    expect(towelPrice?.observedAt.toISOString().slice(0, 10)).toBe("2026-09-10");

    expect(preview.topRepeatItems[0].item.toLowerCase()).toContain("bath towel");
    expect(preview.topRepeatItems[0].occurrences).toBe(2);

    const august = preview.monthlySpend.find((month) => month.month === 8 && month.year === 2026);
    expect(august?.total).toBe(18000);
  });

  it("collects per-row issues without rejecting the whole file", () => {
    const messy = [
      ...rows,
      { date: "not-a-date", supplier: "X", item: "Y", quantity: 1, unit: "u", unitPrice: 1 },
      { date: "2026-08-01", supplier: "", item: "Y", quantity: 1, unit: "u", unitPrice: 1 },
      { date: "2026-08-01", supplier: "Z", item: "Y", quantity: -3, unit: "u", unitPrice: 1 },
    ] as ImportRow[];
    const preview = parseHistoryRows(messy);
    expect(preview.issues).toHaveLength(3);
    expect(preview.issues.map((issue) => issue.reason)).toEqual(["Unreadable date", "Missing supplier", "Invalid quantity"]);
    expect(preview.totals.accepted).toBe(5);
  });

  it("tolerates European decimals and thousands separators in prices", () => {
    const preview = parseHistoryRows([
      { date: "2026-10-01", supplier: "S", item: "I", quantity: 2, unit: "case", unitPrice: "1.450,50" as unknown as number },
    ]);
    expect(preview.totals.accepted).toBe(1);
    expect(preview.latestPrices[0].unitPrice).toBe(1450.5);
  });

  it("caps the repeat basket to the requested top count", () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      date: "2026-10-01", supplier: "S", item: `Item ${index}`, quantity: 1, unit: "u", unitPrice: 10,
    }));
    expect(parseHistoryRows(many).topRepeatItems).toHaveLength(30);
    expect(parseHistoryRows(many, 10).topRepeatItems).toHaveLength(10);
  });
});
