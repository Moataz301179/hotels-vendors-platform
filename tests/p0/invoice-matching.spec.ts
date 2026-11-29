import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  fingerprintDocumentSet,
  matchDocumentSet,
} from "../../lib/invoice-matching/engine";
import { buildPayablesExport, toPayablesCsv } from "../../lib/invoice-matching/export";
import {
  createInMemoryInvoiceMatchRepository,
  type StoredMatchRecord,
} from "../../lib/invoice-matching/repository";
import { buildExceptionReview } from "../../lib/invoice-matching/review";
import {
  DEFAULT_TOLERANCES,
  type ExceptionSource,
  type InvoiceMatchResult,
  type MatchDocument,
  type MatchTolerances,
  type PayablesSource,
} from "../../lib/invoice-matching/types";

const TENANT = "tenant-alpha";
const OTHER_TENANT = "tenant-beta";

function document(overrides: Partial<MatchDocument> = {}): MatchDocument {
  return {
    tenantId: TENANT,
    invoiceId: "inv-1",
    orderId: "ord-1",
    goodsReceiptId: "grn-1",
    invoiceNumber: "INV-001",
    invoiceIssueDate: "2026-11-20T00:00:00.000Z",
    invoiceDueDate: "2026-12-20T00:00:00.000Z",
    poNumber: "PO-001",
    grnNumber: "GRN-001",
    supplierName: "Cairo Hospitality Supply",
    supplierTaxId: "TAX-SUP-1",
    hotelName: "Nile View Hotel",
    hotelTaxId: "TAX-HOT-1",
    currency: "EGP",
    subtotalMinor: 100000,
    taxMinor: 14000,
    totalMinor: 114000,
    netPayableMinor: 114000,
    poLines: [
      { lineId: "po-1", sku: "SKU-1", quantity: 10, unitPriceMinor: 10000 },
    ],
    grnLines: [
      {
        lineId: "grn-line-1",
        orderLineId: "po-1",
        sku: "SKU-1",
        acceptedQuantity: 10,
      },
    ],
    invoiceLines: [
      {
        lineId: "inv-line-1",
        poLineId: "po-1",
        sku: "SKU-1",
        quantity: 10,
        unitPriceMinor: 10000,
      },
    ],
    ...overrides,
  };
}

function stored(
  result: InvoiceMatchResult,
  overrides: Partial<StoredMatchRecord> = {}
): StoredMatchRecord {
  return {
    id: `record-${result.invoiceId}`,
    tenantId: result.tenantId,
    invoiceId: result.invoiceId,
    status: result.status,
    fingerprint: result.fingerprint,
    approvedForPayables: false,
    approvedAt: null,
    summary: { document: result.document },
    discrepancies: result.discrepancies.map((item) => ({
      reason: item.reason,
      lineRef: item.lineRef,
      field: item.field,
      expectedValue: String(item.expectedValue),
      actualValue: String(item.actualValue),
      delta: String(item.delta),
      tolerance: String(item.tolerance),
      message: item.message,
    })),
    ...overrides,
  };
}

function payablesSource(
  result: InvoiceMatchResult,
  overrides: Partial<PayablesSource> = {}
): PayablesSource {
  return {
    matchRecordId: `record-${result.invoiceId}`,
    tenantId: result.tenantId,
    invoiceId: result.invoiceId,
    status: result.status,
    fingerprint: result.fingerprint,
    approvedForPayables: true,
    approvedAt: "2026-11-21T09:00:00.000Z",
    document: result.document,
    ...overrides,
  };
}

describe("three-way matching statuses", () => {
  it("returns MATCHED with no discrepancies for a complete document set", () => {
    const result = matchDocumentSet(document());
    expect(result.status).toBe("MATCHED");
    expect(result.discrepancies).toEqual([]);
    expect(result.summary.byStatus.MATCHED).toBe(1);
  });

  it("returns PRICE_VARIANCE when the invoice unit price exceeds tolerance", () => {
    const result = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10100,
          },
        ],
      })
    );
    expect(result.status).toBe("PRICE_VARIANCE");
    expect(result.discrepancies).toHaveLength(1);
    expect(result.discrepancies[0]).toMatchObject({
      reason: "PRICE_VARIANCE",
      lineRef: "inv-line-1",
      field: "PRICE_VS_ORDER",
      expectedValue: 10000,
      actualValue: 10100,
      delta: 100,
      tolerance: 25,
    });
  });

  it("returns QUANTITY_VARIANCE with both order and receipt numbers", () => {
    const result = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 12,
            unitPriceMinor: 10000,
          },
        ],
      })
    );
    expect(result.status).toBe("QUANTITY_VARIANCE");
    expect(
      result.discrepancies.map((item) => ({
        field: item.field,
        expected: item.expectedValue,
        actual: item.actualValue,
        delta: item.delta,
      }))
    ).toEqual([
      { field: "QUANTITY_VS_ORDER", expected: 10, actual: 12, delta: 2 },
      { field: "QUANTITY_VS_RECEIPT", expected: 10, actual: 12, delta: 2 },
    ]);
  });

  it("returns MISSING_RECEIPT when no goods receipt exists", () => {
    const result = matchDocumentSet(
      document({ goodsReceiptId: null, grnLines: [] })
    );
    expect(result.status).toBe("MISSING_RECEIPT");
    expect(result.discrepancies[0]).toMatchObject({
      reason: "MISSING_RECEIPT",
      expectedValue: 10,
      actualValue: 0,
      delta: 10,
    });
  });

  it("returns UNMATCHED_LINE when an invoice line references an unknown PO line", () => {
    const result = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-missing",
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10000,
          },
        ],
      })
    );
    expect(result.status).toBe("UNMATCHED_LINE");
    expect(result.discrepancies.map((item) => item.reason)).toEqual([
      "UNMATCHED_INVOICE_LINE",
      "UNMATCHED_PO_LINE",
    ]);
  });

  it("links a line by unique SKU when no poLineId is supplied", () => {
    const result = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: null,
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10000,
          },
        ],
      })
    );
    expect(result.status).toBe("MATCHED");
    expect(result.lineResults[0].invoiceLineId).toBe("inv-line-1");
  });

  it("treats an ambiguous SKU as an unmatched line", () => {
    const result = matchDocumentSet(
      document({
        poLines: [
          { lineId: "po-1", sku: "SKU-1", quantity: 5, unitPriceMinor: 10000 },
          { lineId: "po-2", sku: "SKU-1", quantity: 5, unitPriceMinor: 10000 },
        ],
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: null,
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10000,
          },
        ],
      })
    );
    expect(result.status).toBe("UNMATCHED_LINE");
    expect(result.discrepancies[0].message).toContain("ambiguous");
  });
});

describe("tolerances and fingerprint determinism", () => {
  const percentTolerance: MatchTolerances = {
    quantity: { absoluteUnits: 0, percentBps: 100 },
    price: { absoluteMinorUnits: 0, percentBps: 0 },
  };

  function largeDocument(quantity: number): MatchDocument {
    return document({
      poLines: [
        { lineId: "po-1", sku: "SKU-1", quantity: 1000, unitPriceMinor: 10000 },
      ],
      grnLines: [
        {
          lineId: "grn-line-1",
          orderLineId: "po-1",
          sku: "SKU-1",
          acceptedQuantity: 1000,
        },
      ],
      invoiceLines: [
        {
          lineId: "inv-line-1",
          poLineId: "po-1",
          sku: "SKU-1",
          quantity,
          unitPriceMinor: 10000,
        },
      ],
    });
  }

  it("accepts a quantity inside the percentage allowance", () => {
    expect(matchDocumentSet(largeDocument(1009), percentTolerance).status).toBe("MATCHED");
  });

  it("rejects a quantity one unit outside the allowance", () => {
    const result = matchDocumentSet(largeDocument(1011), percentTolerance);
    expect(result.status).toBe("QUANTITY_VARIANCE");
    expect(result.discrepancies[0].tolerance).toBe(10);
  });

  it("accepts a price at the 25 bps boundary and rejects the next minor unit", () => {
    const atBoundary = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10025,
          },
        ],
      }),
      DEFAULT_TOLERANCES
    );
    const outside = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10026,
          },
        ],
      }),
      DEFAULT_TOLERANCES
    );
    expect(atBoundary.status).toBe("MATCHED");
    expect(outside.status).toBe("PRICE_VARIANCE");
  });

  it("rejects negative tolerances", () => {
    expect(() =>
      matchDocumentSet(document(), {
        quantity: { absoluteUnits: -1, percentBps: 0 },
        price: { absoluteMinorUnits: 0, percentBps: 25 },
      })
    ).toThrow(RangeError);
  });

  it("produces the same fingerprint for reordered keys and lines", () => {
    const base = document();
    const reordered: MatchDocument = {
      netPayableMinor: base.netPayableMinor,
      invoiceLines: [...base.invoiceLines],
      totalMinor: base.totalMinor,
      tenantId: base.tenantId,
      grnLines: [...base.grnLines],
      subtotalMinor: base.subtotalMinor,
      invoiceId: base.invoiceId,
      taxMinor: base.taxMinor,
      poLines: [...base.poLines],
      orderId: base.orderId,
      currency: base.currency,
      goodsReceiptId: base.goodsReceiptId,
      invoiceNumber: base.invoiceNumber,
      invoiceIssueDate: base.invoiceIssueDate,
      invoiceDueDate: base.invoiceDueDate,
      poNumber: base.poNumber,
      grnNumber: base.grnNumber,
      supplierName: base.supplierName,
      supplierTaxId: base.supplierTaxId,
      hotelName: base.hotelName,
      hotelTaxId: base.hotelTaxId,
    };
    const multiLine = document({
      poLines: [
        ...base.poLines,
        { lineId: "po-2", sku: "SKU-2", quantity: 1, unitPriceMinor: 500 },
      ],
    });

    expect(matchDocumentSet(base).fingerprint).toBe(
      fingerprintDocumentSet(reordered, DEFAULT_TOLERANCES)
    );
    expect(matchDocumentSet(multiLine).fingerprint).toBe(
      matchDocumentSet({ ...multiLine, poLines: [...multiLine.poLines].reverse() })
        .fingerprint
    );
    expect(
      fingerprintDocumentSet(base, {
        quantity: { absoluteUnits: 1, percentBps: 0 },
        price: DEFAULT_TOLERANCES.price,
      })
    ).not.toBe(fingerprintDocumentSet(base, DEFAULT_TOLERANCES));
  });
});

describe("payables export", () => {
  it("exports only approved MATCHED records from the authenticated tenant", async () => {
    const matched = matchDocumentSet(document());
    const exception = matchDocumentSet(
      document({
        invoiceId: "inv-2",
        invoiceNumber: "INV-002",
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 10,
            unitPriceMinor: 10100,
          },
        ],
      })
    );
    const repository = createInMemoryInvoiceMatchRepository([
      stored(matched, { approvedForPayables: true, approvedAt: "2026-11-21T09:00:00Z" }),
      stored(matched, { id: "record-unapproved" }),
      stored(exception, {
        id: "record-exception",
        invoiceId: "inv-2",
        status: exception.status,
        fingerprint: exception.fingerprint,
        approvedForPayables: true,
      }),
      stored(matched, {
        id: "record-other-tenant",
        tenantId: OTHER_TENANT,
        approvedForPayables: true,
        summary: { document: { ...matched.document, tenantId: OTHER_TENANT } },
      }),
    ]);

    const result = buildPayablesExport(
      await repository.listApprovedMatched(TENANT),
      TENANT
    );
    expect(result.rowCount).toBe(1);
    expect(result.rows[0].invoiceNumber).toBe("INV-001");
    expect(result.rows[0].netPayableMinor).toBe("114000");
    expect(result.rows[0].matchFingerprint).toBe(matched.fingerprint);
    expect(result.csv).not.toContain("INV-002");
  });

  it("escapes CSV fields and keeps the JSON payload deterministic", () => {
    const result = matchDocumentSet(
      document({ supplierName: 'Cairo, "Central" Supply' })
    );
    const source = payablesSource(result);
    const first = buildPayablesExport([source, source], TENANT);
    const reversed = buildPayablesExport([source, source], TENANT);

    expect(first.csv).toContain('"Cairo, ""Central"" Supply"');
    expect(first.json).toBe(reversed.json);
    expect(first.exportId).toBe(reversed.exportId);
    expect(JSON.parse(first.json)).toMatchObject({
      schemaVersion: "1.0",
      exportId: first.exportId,
      rowCount: 1,
    });
  });

  it("changes the export id when an eligible fingerprint changes", () => {
    const left = matchDocumentSet(document());
    const right = matchDocumentSet(document({ supplierTaxId: "TAX-SUP-2" }));
    const first = buildPayablesExport([payablesSource(left)], TENANT);
    const second = buildPayablesExport([payablesSource(right)], TENANT);
    expect(first.exportId).not.toBe(second.exportId);
  });

  it("returns a header-only CSV when there is nothing eligible", () => {
    const result = buildPayablesExport([], TENANT);
    const lines = result.csv.trimEnd().split("\r\n");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe(
      [
        "tenant_id",
        "invoice_number",
        "invoice_issue_date",
        "invoice_due_date",
        "supplier_name",
        "supplier_tax_id",
        "hotel_name",
        "hotel_tax_id",
        "currency",
        "po_number",
        "grn_number",
        "subtotal_minor",
        "tax_minor",
        "total_minor",
        "net_payable_minor",
        "match_fingerprint",
        "matched_at",
      ].join(",")
    );
    expect(toPayablesCsv([])).toBe(`${lines[0]}\r\n`);
  });
});

describe("exception review view model", () => {
  it("returns no placeholder rows for an empty result", () => {
    expect(buildExceptionReview([])).toEqual([]);
    const matched = matchDocumentSet(document());
    expect(
      buildExceptionReview([
        {
          ...payablesSource(matched),
          discrepancies: [],
        } satisfies ExceptionSource,
      ])
    ).toEqual([]);
  });

  it("lists only exception documents with their real reasons", () => {
    const exception = matchDocumentSet(
      document({
        invoiceLines: [
          {
            lineId: "inv-line-1",
            poLineId: "po-1",
            sku: "SKU-1",
            quantity: 11,
            unitPriceMinor: 10000,
          },
        ],
      })
    );
    const review = buildExceptionReview([
      {
        ...payablesSource(exception, { status: exception.status }),
        discrepancies: exception.discrepancies.map((item) => ({
          reason: item.reason,
          lineRef: item.lineRef,
          field: item.field,
          expectedValue: String(item.expectedValue),
          actualValue: String(item.actualValue),
          delta: String(item.delta),
          tolerance: String(item.tolerance),
          message: item.message,
        })),
      },
    ]);
    expect(review).toHaveLength(1);
    expect(review[0].status).toBe("QUANTITY_VARIANCE");
    expect(review[0].discrepancies[0]).toMatchObject({
      reason: "QUANTITY_VARIANCE",
      expectedValue: "10",
      actualValue: "11",
      delta: "1",
    });
  });
});

describe("Light Atelier styling guard", () => {
  it("uses warm paper tones with no indigo or blue values", () => {
    const css = readFileSync(
      new URL(
        "../../app/(dashboard)/finance/invoice-matching/page.module.css",
        import.meta.url
      ),
      "utf8"
    );
    expect(css).not.toMatch(/indigo|blue/i);
    const hexColors = css.match(/#([0-9a-f]{6})/gi) ?? [];
    expect(hexColors.length).toBeGreaterThan(0);
    for (const hex of hexColors) {
      const value = hex.slice(1);
      const red = Number.parseInt(value.slice(0, 2), 16);
      const green = Number.parseInt(value.slice(2, 4), 16);
      const blue = Number.parseInt(value.slice(4, 6), 16);
      expect(blue).toBeLessThanOrEqual(red);
      expect(green).toBeLessThanOrEqual(red + 8);
    }
  });
});
