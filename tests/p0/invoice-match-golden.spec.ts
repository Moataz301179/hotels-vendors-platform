import { describe, expect, it } from "vitest";
import { buildInvoiceMatchResult } from "@/lib/accounting/invoice-match-service";

const baseRules = {
  "tenant-1": {
    Food: { category: "Food" as const, weightTolBps: 200, countTolBps: 0, priceTolBps: 0, minExpiryDays: 0 },
  },
};

describe("STEP 1 invoice match golden cases (shadow, lib/accounting/matching.ts)", () => {
  it("exact match passes", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-exact",
      toleranceRules: baseRules,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 100, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-exact", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 100 }],
      }],
    });
    expect(r.passed).toBe(true);
    expect(r.status).toBe("MATCHED");
    expect(r.exceptions).toEqual([]);
  });

  it("short delivery creates quantity exception (shadow - no blocking mutation)", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-short",
      toleranceRules: baseRules,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 100, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 8, acceptedQuantity: 8, rejectedQuantity: 2 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-short", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 100 }],
      }],
    });
    expect(r.passed).toBe(false);
    expect(r.status).toBe("EXCEPTION");
    expect(r.exceptions.some(e => e.field === "QUANTITY")).toBe(true);
  });

  it("price drift creates price exception", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-price",
      toleranceRules: baseRules,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 100, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-price", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 110 }],
      }],
    });
    expect(r.passed).toBe(false);
    expect(r.exceptions).toEqual(expect.arrayContaining([expect.objectContaining({ field: "PRICE", poValue: 100, invoiceValue: 110 })]));
  });

  it("tax drift creates tax/total exception", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-tax",
      toleranceRules: baseRules,
      poTaxAmount: 140,
      invoiceTaxAmount: 200,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 100, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-tax", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 100 }],
      }],
    });
    expect(r.passed).toBe(false);
    expect(r.exceptions.some(e => e.field === "TAX")).toBe(true);
  });

  it("partial receipt is flagged as quantity exception against full invoice", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-partial",
      toleranceRules: baseRules,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 50, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 6, acceptedQuantity: 6, rejectedQuantity: 0 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-partial", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 50 }],
      }],
    });
    expect(r.passed).toBe(false);
    expect(r.exceptions.find(e => e.field === "QUANTITY")).toMatchObject({ grnValue: 6, invoiceValue: 10 });
  });

  it("split invoice across lines sums to PO quantity", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-split",
      toleranceRules: baseRules,
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 100, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }],
        invoiceLines: [
          { id: "il-1", invoiceId: "inv-split", orderId: "ord-1", productId: "p1", quantity: 4, unitPrice: 100 },
          { id: "il-2", invoiceId: "inv-split", orderId: "ord-1", productId: "p1", quantity: 6, unitPrice: 100 },
        ],
      }],
    });
    expect(r.passed).toBe(true);
    expect(r.exceptions).toEqual([]);
  });

  it("repeat submission is detected as duplicate/repeat exception", () => {
    const r = buildInvoiceMatchResult({
      tenantId: "tenant-1",
      invoiceId: "inv-repeat",
      toleranceRules: baseRules,
      previousSubmissionKeys: ["tenant-1:ord-1:INV-001:251.00"],
      submissionKey: "tenant-1:ord-1:INV-001:251.00",
      groups: [{
        orderId: "ord-1",
        poLines: [{ id: "po-1", orderId: "ord-1", productId: "p1", productCategory: "Food", quantity: 10, unitPrice: 25.1, deliveryDate: "2026-11-20" }],
        grnLines: [{ id: "grn-1", grnId: "g1", orderItemId: "po-1", productId: "p1", orderedQuantity: 10, receivedQuantity: 10, acceptedQuantity: 10, rejectedQuantity: 0 }],
        invoiceLines: [{ id: "il-1", invoiceId: "inv-repeat", orderId: "ord-1", productId: "p1", quantity: 10, unitPrice: 25.1 }],
      }],
    });
    expect(r.passed).toBe(false);
    expect(r.exceptions.some(e => e.field === "REPEAT")).toBe(true);
  });
});
