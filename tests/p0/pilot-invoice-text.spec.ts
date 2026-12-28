import { describe, expect, it } from "vitest";
import { normalizeDateToken, normalizeDigits, parseInvoiceText, parseNumberToken } from "@/lib/pilot/invoice-text";

describe("invoice text parser", () => {
  it("reads supplier, number, date, lines and totals from a pasted invoice", () => {
    const parsed = parseInvoiceText([
      "Supplier: Delta Linen",
      "Invoice No: INV-1042",
      "Date: 20/12/2026",
      "Bath towel 70x140   200   85.00   17000.00",
      "Toilet roll 2-ply | 500 | piece | 12.50 | 6250.00",
      "Subtotal: 23250.00",
      "VAT: 3260.00",
      "Total: 26510.00",
    ].join("\n"));

    expect(parsed.supplierName).toBe("Delta Linen");
    expect(parsed.invoiceNumber).toBe("INV-1042");
    expect(parsed.invoiceDate).toBe("2026-12-20");
    expect(parsed.lines).toEqual([
      { description: "Bath towel 70x140", quantity: 200, unitPrice: 85, lineTotal: 17000 },
      { description: "Toilet roll 2-ply", quantity: 500, unit: "piece", unitPrice: 12.5, lineTotal: 6250 },
    ]);
    expect(parsed.subtotal).toBe(23250);
    expect(parsed.tax).toBe(3260);
    expect(parsed.total).toBe(26510);
    expect(parsed.warnings).toEqual([]);
  });

  it("reads the qty x description @ price form and | separated totals", () => {
    const parsed = parseInvoiceText("Invoice # A-77\n2026-11-03\n250 x Guest shampoo 30ml @ 18.50\nTotal: 4625.00");
    expect(parsed.invoiceNumber).toBe("A-77");
    expect(parsed.invoiceDate).toBe("2026-11-03");
    expect(parsed.lines).toEqual([{ description: "Guest shampoo 30ml", quantity: 250, unitPrice: 18.5, lineTotal: 4625 }]);
    expect(parsed.total).toBe(4625);
  });

  it("reads Arabic-Indic digits and derives the total from subtotal and tax", () => {
    const parsed = parseInvoiceText("المورد: مورد التنظيف\nرقم الفاتورة: ٢٠٢٦\nالتاريخ: ٢٠٢٦/١٢/٢١\nمنظف أرضيات ٢٥ ١٢٠ ٣٠٠٠\nالصافي: ٣٠٠٠\nالضريبة: ٤٢٠");
    expect(parsed.supplierName).toBe("مورد التنظيف");
    expect(parsed.invoiceNumber).toBe("2026");
    expect(parsed.invoiceDate).toBe("2026-12-21");
    expect(parsed.lines).toEqual([{ description: "منظف أرضيات", quantity: 25, unitPrice: 120, lineTotal: 3000 }]);
    expect(parsed.subtotal).toBe(3000);
    expect(parsed.tax).toBe(420);
    expect(parsed.total).toBe(3420);
  });

  it("warns on a line total that does not equal quantity × unit price", () => {
    const parsed = parseInvoiceText("Bath towel 70x140   200   85.00   19000.00");
    expect(parsed.lines[0]).toMatchObject({ quantity: 200, unitPrice: 85, lineTotal: 19000 });
    expect(parsed.warnings.some((warning) => warning.includes("does not equal"))).toBe(true);
  });

  it("invents nothing when the text is unreadable", () => {
    const parsed = parseInvoiceText("handwritten note, call Ahmed\r\n???");
    expect(parsed.supplierName).toBeUndefined();
    expect(parsed.invoiceNumber).toBeUndefined();
    expect(parsed.invoiceDate).toBeUndefined();
    expect(parsed.lines).toEqual([]);
    expect(parsed.warnings).toContain("Supplier name was not recognised; choose or type it.");
    expect(parsed.warnings).toContain("No line items were recognised; add them manually.");
  });

  it("normalises number and date tokens without guessing", () => {
    expect(parseNumberToken("17,000.00 EGP")).toBe(17000);
    expect(parseNumberToken("1,250")).toBe(1250);
    expect(parseNumberToken("85,50")).toBe(85.5);
    expect(parseNumberToken("n/a")).toBeNull();
    expect(normalizeDigits("١٢٣٤")).toBe("1234");
    expect(normalizeDateToken("31/02/2026")).toBeNull();
    expect(normalizeDateToken("20-12-26")).toBe("2026-12-20");
  });
});
