import { describe, expect, it } from "vitest";
import {
  assembleClosePack,
  classifyHvInvoice,
  findPriceVarianceOpportunities,
  normalizeItemKey,
  orderGaps,
  paymentState,
  pilotCategoryForProduct,
  receiptGapExceptions,
  receiptGapOpportunities,
  type HvPackInvoice,
  type HvPackOrder,
  type PackLine,
  type RawOrder,
  type RawPilotInvoice,
} from "@/lib/pilot/close-pack";

const day = (value: string) => new Date(value);

function hvOrder(overrides: Partial<HvPackOrder> = {}): HvPackOrder {
  return {
    id: "order-1", orderNumber: "PO-1001", currency: "EGP", shippingCost: 0, supplierName: "Delta Linen",
    createdAt: day("2026-12-05T00:00:00.000Z"),
    items: [{ id: "item-1", description: "Bath towel 70x140", category: "LINEN", unit: "piece", quantity: 10, unitPrice: 100 }],
    grns: [{ id: "grn-1", grnNumber: "GRN-1", acceptedAt: day("2026-12-08T00:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-08T00:00:00.000Z"), lines: [{ orderItemId: "item-1", acceptedQuantity: 10 }] }],
    ...overrides,
  };
}

function hvInvoice(overrides: Partial<HvPackInvoice> = {}): HvPackInvoice {
  return {
    id: "invoice-1", invoiceNumber: "INV-5001", issueDate: day("2026-12-09T00:00:00.000Z"), createdAt: day("2026-12-09T00:00:00.000Z"),
    currency: "EGP", subtotal: 1000, tax: 0, total: 1000, ...overrides,
  };
}

describe("pilot categories and item keys", () => {
  it("maps housekeeping products to linen, chemicals or other", () => {
    expect(pilotCategoryForProduct({ name: "Bath towel 70x140", category: "CONSUMABLES", subcategory: "Bed Linens" })).toBe("LINEN");
    expect(pilotCategoryForProduct({ name: "Laundry Detergent 5kg", category: "CONSUMABLES", subcategory: "Cleaning" })).toBe("CHEMICALS");
    expect(pilotCategoryForProduct({ name: "Glass cleaner 750ml", category: "CONSUMABLES", subcategory: null })).toBe("CHEMICALS");
    expect(pilotCategoryForProduct({ name: "Kitchen gas valve", category: "FFE", subcategory: null })).toBe("OTHER");
  });

  it("normalises the same item written with different case and punctuation", () => {
    expect(normalizeItemKey("Bath Towel, 70x140", "Piece")).toBe(normalizeItemKey("bath towel 70x140", "piece"));
    expect(normalizeItemKey("Bath towel 70x140", "piece")).not.toBe(normalizeItemKey("Bath towel 70x140", "kg"));
  });
});

describe("invoice classification against PO and GRN", () => {
  it("matches an invoice to PO and accepted GRN and measures 48 hours from the invoice record", () => {
    const within = classifyHvInvoice(hvOrder({ grns: [{ id: "g", grnNumber: "GRN-1", acceptedAt: day("2026-12-10T23:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-08T00:00:00.000Z"), lines: [{ orderItemId: "item-1", acceptedQuantity: 10 }] }] }), hvInvoice());
    expect(within.status).toBe("MATCHED");
    expect(within.matchedWithin48h).toBe(true);
    expect(within.exceptions).toEqual([]);

    const late = classifyHvInvoice(hvOrder({ grns: [{ id: "g", grnNumber: "GRN-1", acceptedAt: day("2026-12-11T00:01:00.000Z"), receivedAt: null, createdAt: day("2026-12-08T00:00:00.000Z"), lines: [{ orderItemId: "item-1", acceptedQuantity: 10 }] }] }), hvInvoice());
    expect(late.status).toBe("MATCHED");
    expect(late.matchedWithin48h).toBe(false);
  });

  it("treats a receipt recorded before the invoice as matched within 48 hours", () => {
    const result = classifyHvInvoice(hvOrder(), hvInvoice({ createdAt: day("2026-12-10T00:00:00.000Z") }));
    expect(result.status).toBe("MATCHED");
    expect(result.matchedWithin48h).toBe(true);
  });

  it("raises NO_GRN when no accepted receipt exists and includes delivery in the amount basis", () => {
    const noGrn = classifyHvInvoice(hvOrder({ grns: [] }), hvInvoice());
    expect(noGrn.status).toBe("NO_GRN");
    expect(noGrn.matchedWithin48h).toBeNull();
    expect(noGrn.exceptions[0]).toMatchObject({ kind: "NO_GRN", fingerprint: "NO_GRN:invoice-1", amount: 1000 });

    const withDelivery = classifyHvInvoice(hvOrder({ shippingCost: 50 }), hvInvoice({ subtotal: 1050, total: 1050 }));
    expect(withDelivery.status).toBe("MATCHED");
  });

  it("flags an amount variance when the invoice basis differs from the accepted receipt value", () => {
    const result = classifyHvInvoice(hvOrder(), hvInvoice({ subtotal: 1100, total: 1100 }));
    expect(result.status).toBe("AMOUNT_VARIANCE");
    expect(result.varianceAmount).toBe(100);
    expect(result.matchedWithin48h).toBeNull();
    expect(result.exceptions[0]).toMatchObject({ kind: "AMOUNT_VARIANCE", amount: 100 });
  });

  it("marks a short accepted quantity as QTY_VARIANCE without inventing an amount variance", () => {
    const order = hvOrder({ grns: [{ id: "g", grnNumber: "GRN-1", acceptedAt: day("2026-12-08T00:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-08T00:00:00.000Z"), lines: [{ orderItemId: "item-1", acceptedQuantity: 8 }] }] });
    const result = classifyHvInvoice(order, hvInvoice({ subtotal: 800, total: 800 }));
    expect(result.status).toBe("QTY_VARIANCE");
    expect(result.exceptions).toEqual([]);
  });
});

describe("payments and receipt gaps", () => {
  it("derives payment state from confirmed payments and a recorded payable amount", () => {
    expect(paymentState(1000, [], null)).toEqual({ paidAmount: 0, status: "UNPAID" });
    expect(paymentState(1000, [{ amount: 400, status: "PAID", paidAt: day("2026-12-20") }], null)).toEqual({ paidAmount: 400, status: "PARTIAL" });
    expect(paymentState(1000, [{ amount: 1000, status: "PAID", paidAt: day("2026-12-20") }], null)).toEqual({ paidAmount: 1000, status: "PAID" });
    expect(paymentState(1000, [], 1000)).toEqual({ paidAmount: 1000, status: "PAID" });
    expect(paymentState(1000, [{ amount: 1000, status: "PENDING", paidAt: null }], null)).toEqual({ paidAmount: 0, status: "UNPAID" });
  });

  it("derives receipt gaps only for orders that have an accepted delivery, with exception and opportunity views", () => {
    const shortOrder = hvOrder({
      id: "order-2", orderNumber: "PO-1002",
      items: [{ id: "item-2", description: "Laundry Detergent 5kg", category: "CHEMICALS", unit: "kg", quantity: 10, unitPrice: 220 }],
      grns: [{ id: "g2", grnNumber: "GRN-2", acceptedAt: day("2026-12-12T00:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-12T00:00:00.000Z"), lines: [{ orderItemId: "item-2", acceptedQuantity: 8 }] }],
    });
    const unreceived = hvOrder({ id: "order-3", orderNumber: "PO-1003", grns: [] });
    const gaps = orderGaps([shortOrder, unreceived]);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ gap: 2, value: 440 });

    const exceptions = receiptGapExceptions(gaps);
    expect(exceptions[0]).toMatchObject({ fingerprint: "RECEIPT_GAP:order-2:item-2", kind: "RECEIPT_GAP", amount: 440, currency: "EGP" });
    const opportunities = receiptGapOpportunities(gaps);
    expect(opportunities[0]).toMatchObject({ kind: "RECEIPT_GAP", amount: 440, currency: "EGP" });
    expect(opportunities[0].methodology).toContain("ordered quantity minus accepted");
  });
});

describe("calculated price-variance opportunities", () => {
  const line = (overrides: Partial<PackLine>): PackLine => ({
    description: "Bath towel 70x140", category: "LINEN", unit: "piece", quantity: 10, unitPrice: 100, lineTotal: 1000,
    supplierName: "Delta Linen", invoiceNumber: "INV-1", date: "2026-12-10", currency: "EGP", source: "PILOT", ...overrides,
  });

  it("reports a material variance against the lowest observed price with a published method", () => {
    const opportunities = findPriceVarianceOpportunities([
      line({ quantity: 10, unitPrice: 100, supplierName: "Delta Linen" }),
      line({ quantity: 20, unitPrice: 85, supplierName: "Royal Linens" }),
    ]);
    expect(opportunities).toHaveLength(1);
    expect(opportunities[0]).toMatchObject({ kind: "PRICE_VARIANCE", amount: 150, currency: "EGP" });
    expect(opportunities[0].amount).toBe(150); // 10 × (100 − 85) = 150; the lower line adds nothing
    expect(opportunities[0].methodology).toContain("lowest observed unit price");
    expect(opportunities[0].lines.map((entry) => entry.unitPrice)).toEqual([85, 100]);
  });

  it("ignores variances below the 3% threshold and lines whose unit differs", () => {
    expect(findPriceVarianceOpportunities([line({ unitPrice: 100 }), line({ unitPrice: 98 })]).filter((item) => item.kind === "PRICE_VARIANCE")).toEqual([]);
    expect(findPriceVarianceOpportunities([line({ unitPrice: 100, unit: "piece" }), line({ unitPrice: 50, unit: "kg" })]).filter((item) => item.kind === "PRICE_VARIANCE")).toEqual([]);
  });
});

describe("close pack assembly", () => {
  const rawOrder = (overrides: Partial<RawOrder> & { id: string; orderNumber: string }): RawOrder => ({
    currency: "EGP", shippingCost: 0, createdAt: day("2026-12-05T00:00:00.000Z"), supplier: { name: "Delta Linen" },
    items: [], goodsReceiptNotes: [], invoices: [], ...overrides,
  });
  const product = (name: string, subcategory: string | null, unit: string, price: number) => ({ name, category: "CONSUMABLES", subcategory, unitOfMeasure: unit, unitPrice: price });

  const orders: RawOrder[] = [
    rawOrder({
      id: "order-a", orderNumber: "PO-1001",
      items: [{ id: "a1", quantity: 200, unitPrice: 85, product: product("Bath towel 70x140", "Bed Linens", "piece", 85) }],
      goodsReceiptNotes: [{ id: "ga", grnNumber: "GRN-1", acceptedAt: day("2026-12-12T09:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-10T09:00:00.000Z"), lineItems: [{ orderItemId: "a1", acceptedQuantity: 200 }] }],
      invoices: [{ id: "i-a", invoiceNumber: "INV-5001", issueDate: day("2026-12-11T00:00:00.000Z"), createdAt: day("2026-12-10T09:00:00.000Z"), currency: "EGP", subtotal: 17000, vatAmount: 0, total: 17000, payments: [{ amount: 17000, status: "PAID", paidAt: day("2026-12-20T00:00:00.000Z") }] }],
    }),
    rawOrder({
      id: "order-b", orderNumber: "PO-1002", supplier: { name: "Fighter Flash" },
      items: [{ id: "b1", quantity: 10, unitPrice: 220, product: product("Laundry Detergent 5kg", "Cleaning", "kg", 220) }],
      goodsReceiptNotes: [{ id: "gb", grnNumber: "GRN-2", acceptedAt: day("2026-12-12T08:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-12T08:00:00.000Z"), lineItems: [{ orderItemId: "b1", acceptedQuantity: 8 }] }],
      invoices: [{ id: "i-b", invoiceNumber: "INV-5002", issueDate: day("2026-12-12T00:00:00.000Z"), createdAt: day("2026-12-12T10:00:00.000Z"), currency: "EGP", subtotal: 2300, vatAmount: 0, total: 2300, payments: [] }],
    }),
    rawOrder({
      id: "order-c", orderNumber: "PO-1003", supplier: { name: "Fighter Flash" },
      items: [{ id: "c1", quantity: 20, unitPrice: 30, product: product("Glass cleaner 750ml", "Cleaning", "bottle", 30) }],
      goodsReceiptNotes: [],
      invoices: [{ id: "i-c", invoiceNumber: "INV-5003", issueDate: day("2026-12-13T00:00:00.000Z"), createdAt: day("2026-12-13T00:00:00.000Z"), currency: "EGP", subtotal: 600, vatAmount: 0, total: 600, payments: [] }],
    }),
  ];

  const pilotInvoices: RawPilotInvoice[] = [{
    id: "pilot-1", supplierName: "Delta Linen", invoiceNumber: "INV-EXT-1", invoiceDate: day("2026-12-08T00:00:00.000Z"),
    category: "LINEN", currency: "EGP", subtotal: 11050, tax: 0, total: 11050,
    lines: [
      { description: "Bath towel 70x140", category: null, quantity: 100, unit: "piece", unitPrice: 100 },
      { description: "Laundry Detergent 5kg", category: "CHEMICALS", quantity: 5, unit: "kg", unitPrice: 210 },
    ],
  }];

  const base = { property: { id: "prop-1", name: "Hurghada Resort", tenantId: "tenant-1" }, from: "2026-12-01", to: "2026-12-31" };

  it("classifies PO-backed and external invoices, derives exceptions and calculated opportunities", () => {
    const pack = assembleClosePack({ ...base, category: "ALL", orders, pilotInvoices, payables: [] });

    expect(pack.invoices.map((invoice) => [invoice.invoiceNumber, invoice.source, invoice.status, invoice.paymentStatus, invoice.matchedWithin48h])).toEqual([
      ["INV-EXT-1", "PILOT", "NO_PO", "UNRECORDED", null],
      ["INV-5001", "HV", "MATCHED", "PAID", true],
      ["INV-5002", "HV", "AMOUNT_VARIANCE", "UNPAID", null],
      ["INV-5003", "HV", "NO_GRN", "UNPAID", null],
    ]);
    expect(pack.exceptions.map((exception) => [exception.kind, exception.amount])).toEqual([
      ["AMOUNT_VARIANCE", 540],
      ["NO_GRN", 600],
      ["RECEIPT_GAP", 440],
    ]);
    expect(pack.opportunities.map((opportunity) => [opportunity.kind, opportunity.amount])).toEqual([
      ["PRICE_VARIANCE", 1500],
      ["RECEIPT_GAP", 440],
      ["PRICE_VARIANCE", 100],
    ]);
    expect(pack.summary).toEqual({
      invoiceCount: 4, hvInvoiceCount: 3, externalInvoiceCount: 1,
      matchedCount: 1, matchedRate: 1 / 3, matchedWithin48hCount: 1, matchedWithin48hRate: 1 / 3,
      unmatchedCount: 2, receiptGapCount: 1, varianceCount: 1,
      totalInvoiced: 30950, totalPaid: 17000,
      paymentStatus: { paid: 1, partial: 0, unpaid: 2, unrecorded: 1 },
      opportunityTotal: 2040,
      disputedCount: 0, disputedTotal: 0, creditNoteCount: 0, creditNoteTotal: 0,
    });
  });

  it("includes only ISSUED, SUBMITTED and VALIDATED invoices; reports DISPUTED and CREDIT_NOTE separately and excludes DRAFT", () => {
    const statuses = ["DRAFT", "ISSUED", "SUBMITTED", "VALIDATED", "DISPUTED", "CREDIT_NOTE"] as const;
    const invoiceRow = (status: string, index: number, extra: Record<string, unknown> = {}) => ({
      id: `i-${status}`, invoiceNumber: `INV-${status}`, issueDate: day(`2026-12-${String(10 + index).padStart(2, "0")}T00:00:00.000Z`),
      createdAt: day(`2026-12-${String(10 + index).padStart(2, "0")}T09:00:00.000Z`), currency: "EGP",
      status, subtotal: 1000, vatAmount: 0, total: 1000, payments: [], ...extra,
    });
    const statusOrder = rawOrder({
      id: "order-status", orderNumber: "PO-STATUS",
      items: [{ id: "s1", quantity: 10, unitPrice: 100, product: product("Bath towel 70x140", "Bed Linens", "piece", 100) }],
      goodsReceiptNotes: [{ id: "gs", grnNumber: "GRN-S", acceptedAt: day("2026-12-08T09:00:00.000Z"), receivedAt: null, createdAt: day("2026-12-08T00:00:00.000Z"), lineItems: [{ orderItemId: "s1", acceptedQuantity: 10 }] }],
      invoices: statuses.map((status, index) => invoiceRow(status, index, status === "CREDIT_NOTE" ? { returnedAmount: 400 } : {})),
    });
    const pack = assembleClosePack({ ...base, category: "ALL", orders: [statusOrder], pilotInvoices: [], payables: [] });
    expect(pack.invoices.map((invoice) => invoice.invoiceNumber)).toEqual(["INV-ISSUED", "INV-SUBMITTED", "INV-VALIDATED"]);
    expect(pack.disputed.map((invoice) => [invoice.invoiceNumber, invoice.status, invoice.total])).toEqual([["INV-DISPUTED", "DISPUTED", 1000]]);
    expect(pack.creditNotes.map((invoice) => [invoice.invoiceNumber, invoice.status, invoice.total, invoice.returnedAmount])).toEqual([["INV-CREDIT_NOTE", "CREDIT_NOTE", 1000, 400]]);
    expect(pack.invoices.some((invoice) => invoice.invoiceNumber === "INV-DRAFT")).toBe(false);
    expect(pack.summary).toMatchObject({
      invoiceCount: 3, hvInvoiceCount: 3, externalInvoiceCount: 0, matchedCount: 3, matchedRate: 1,
      totalInvoiced: 3000, totalPaid: 0, disputedCount: 1, disputedTotal: 1000, creditNoteCount: 1, creditNoteTotal: 400,
    });
  });

  it("filters the pack by category without splitting the invoice-level match", () => {
    const linen = assembleClosePack({ ...base, category: "LINEN", orders, pilotInvoices, payables: [] });
    expect(linen.invoices.map((invoice) => invoice.invoiceNumber)).toEqual(["INV-EXT-1", "INV-5001"]);
    expect(linen.summary.hvInvoiceCount).toBe(1);
    expect(linen.summary.matchedRate).toBe(1);
    expect(linen.opportunities.map((opportunity) => [opportunity.kind, opportunity.amount])).toEqual([["PRICE_VARIANCE", 1500]]);
    expect(linen.exceptions).toEqual([]);

    const chemicals = assembleClosePack({ ...base, category: "CHEMICALS", orders, pilotInvoices, payables: [] });
    expect(chemicals.invoices.map((invoice) => invoice.invoiceNumber)).toEqual(["INV-EXT-1", "INV-5002", "INV-5003"]);
    expect(chemicals.exceptions.map((exception) => exception.kind)).toEqual(["AMOUNT_VARIANCE", "NO_GRN", "RECEIPT_GAP"]);
    expect(chemicals.opportunities.map((opportunity) => [opportunity.kind, opportunity.amount])).toEqual([["RECEIPT_GAP", 440], ["PRICE_VARIANCE", 100]]);
  });

  it("counts a payable paid amount as payment evidence", () => {
    const pack = assembleClosePack({ ...base, category: "ALL", orders, pilotInvoices: [], payables: [{ invoiceId: "i-b", paidAmount: 2300 }] });
    const invoiceB = pack.invoices.find((invoice) => invoice.invoiceNumber === "INV-5002");
    expect(invoiceB?.paymentStatus).toBe("PAID");
    expect(invoiceB?.paidAmount).toBe(2300);
  });
});
