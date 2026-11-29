/**
 * Stream A — deterministic three-way matching engine.
 *
 * Compares PO, goods receipt and supplier invoice lines using integer quantities
 * and integer minor-unit prices. The result for a document set is a pure
 * function of the inputs, tolerances and ENGINE_VERSION.
 */

import { createHash } from "node:crypto";
import {
  DEFAULT_TOLERANCES,
  DISCREPANCY_REASONS,
  ENGINE_VERSION,
  MATCH_STATUSES,
  type DiscrepancyField,
  type GrnLineInput,
  type InvoiceDiscrepancyReason,
  type InvoiceDiscrepancyRecord,
  type InvoiceLineInput,
  type InvoiceMatchResult,
  type InvoiceMatchStatus,
  type LineMatchResult,
  type MatchDocument,
  type MatchSummary,
  type MatchTolerances,
  type PoLineInput,
} from "./types";

const STATUS_BY_REASON: Record<InvoiceDiscrepancyReason, InvoiceMatchStatus> = {
  UNMATCHED_INVOICE_LINE: "UNMATCHED_LINE",
  UNMATCHED_PO_LINE: "UNMATCHED_LINE",
  MISSING_RECEIPT: "MISSING_RECEIPT",
  QUANTITY_VARIANCE: "QUANTITY_VARIANCE",
  PRICE_VARIANCE: "PRICE_VARIANCE",
};

const STATUS_PRECEDENCE: InvoiceMatchStatus[] = [
  "UNMATCHED_LINE",
  "MISSING_RECEIPT",
  "QUANTITY_VARIANCE",
  "PRICE_VARIANCE",
  "MATCHED",
];

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer`);
  }
}

export function validateTolerances(tolerances: MatchTolerances): void {
  const groups: Array<[Record<string, number>, string]> = [
    [tolerances.quantity as unknown as Record<string, number>, "quantity tolerance"],
    [tolerances.price as unknown as Record<string, number>, "price tolerance"],
  ];
  for (const [group, label] of groups) {
    for (const [key, value] of Object.entries(group)) {
      assertNonNegativeInteger(value, `${label}.${key}`);
    }
  }
}

/** allowance = absolute + floor(reference * bps / 10,000) */
function allowance(reference: number, absolute: number, bps: number): number {
  return absolute + Math.floor((reference * bps) / 10_000);
}

function outsideTolerance(
  expected: number,
  actual: number,
  permitted: number
): boolean {
  return Math.abs(actual - expected) > permitted;
}

function canonicalize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return Object.fromEntries(entries.map(([key, item]) => [key, canonicalize(item)]));
  }
  return value;
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function sortedById<T extends { lineId: string }>(lines: T[]): T[] {
  return [...lines].sort((left, right) => left.lineId.localeCompare(right.lineId));
}

export function fingerprintDocumentSet(
  document: MatchDocument,
  tolerances: MatchTolerances
): string {
  const payload = {
    engineVersion: ENGINE_VERSION,
    tenantId: document.tenantId,
    invoiceId: document.invoiceId,
    orderId: document.orderId,
    goodsReceiptId: document.goodsReceiptId,
    invoiceNumber: document.invoiceNumber,
    invoiceIssueDate: document.invoiceIssueDate,
    invoiceDueDate: document.invoiceDueDate,
    poNumber: document.poNumber,
    grnNumber: document.grnNumber,
    supplierName: document.supplierName,
    supplierTaxId: document.supplierTaxId,
    hotelName: document.hotelName,
    hotelTaxId: document.hotelTaxId,
    currency: document.currency,
    subtotalMinor: document.subtotalMinor,
    taxMinor: document.taxMinor,
    totalMinor: document.totalMinor,
    netPayableMinor: document.netPayableMinor,
    poLines: sortedById(document.poLines),
    grnLines: sortedById(document.grnLines),
    invoiceLines: sortedById(document.invoiceLines),
    tolerances,
  };
  return createHash("sha256").update(stableStringify(payload)).digest("hex");
}

function statusFor(discrepancies: InvoiceDiscrepancyRecord[]): InvoiceMatchStatus {
  if (discrepancies.length === 0) return "MATCHED";
  const ranks = discrepancies.map((item) =>
    STATUS_PRECEDENCE.indexOf(STATUS_BY_REASON[item.reason])
  );
  return STATUS_PRECEDENCE[Math.min(...ranks)] ?? "MATCHED";
}

function makeDiscrepancy(
  reason: InvoiceDiscrepancyReason,
  lineRef: string,
  field: DiscrepancyField,
  expectedValue: number | string,
  actualValue: number | string,
  delta: number,
  tolerance: number | string,
  message: string
): InvoiceDiscrepancyRecord {
  if (!DISCREPANCY_REASONS.includes(reason)) {
    throw new RangeError(`Unknown discrepancy reason: ${reason}`);
  }
  return { reason, lineRef, field, expectedValue, actualValue, delta, tolerance, message };
}

function indexBy<T>(lines: T[], key: (line: T) => string | null): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const line of lines) {
    const value = key(line);
    if (value === null) continue;
    const existing = map.get(value) ?? [];
    existing.push(line);
    map.set(value, existing);
  }
  return map;
}

function emptySummary(): MatchSummary {
  return {
    poLineCount: 0,
    invoiceLineCount: 0,
    grnLineCount: 0,
    matchedLineCount: 0,
    discrepancyCount: 0,
    byStatus: MATCH_STATUSES.reduce(
      (acc, status) => ({ ...acc, [status]: 0 }),
      {} as Record<InvoiceMatchStatus, number>
    ),
  };
}

export function matchDocumentSet(
  document: MatchDocument,
  tolerances: MatchTolerances = DEFAULT_TOLERANCES
): InvoiceMatchResult {
  validateTolerances(tolerances);

  const poLines = sortedById(document.poLines);
  const invoiceLines = sortedById(document.invoiceLines);
  const grnLines = sortedById(document.grnLines);

  for (const line of poLines) {
    assertNonNegativeInteger(line.quantity, `PO line ${line.lineId} quantity`);
    assertNonNegativeInteger(line.unitPriceMinor, `PO line ${line.lineId} unit price`);
  }
  for (const line of invoiceLines) {
    assertNonNegativeInteger(line.quantity, `invoice line ${line.lineId} quantity`);
    assertNonNegativeInteger(line.unitPriceMinor, `invoice line ${line.lineId} unit price`);
  }
  for (const line of grnLines) {
    assertNonNegativeInteger(line.acceptedQuantity, `GRN line ${line.lineId} accepted quantity`);
  }
  for (const [label, value] of Object.entries({
    subtotalMinor: document.subtotalMinor,
    taxMinor: document.taxMinor,
    totalMinor: document.totalMinor,
    netPayableMinor: document.netPayableMinor,
  })) {
    assertNonNegativeInteger(value, label);
  }

  const poById = indexBy(poLines, (line) => line.lineId);
  const poBySku = indexBy(poLines, (line) => line.sku);
  const grnByOrderLine = indexBy(grnLines, (line) => line.orderLineId);
  const grnBySku = indexBy(grnLines, (line) => line.sku);
  const invoiceByPoLine = new Map<string, InvoiceLineInput[]>();

  const discrepancies: InvoiceDiscrepancyRecord[] = [];

  for (const line of invoiceLines) {
    let target: PoLineInput | undefined;
    if (line.poLineId !== null) {
      target = poById.get(line.poLineId)?.[0];
      if (!target) {
        discrepancies.push(
          makeDiscrepancy(
            "UNMATCHED_INVOICE_LINE",
            line.lineId,
            "LINE_LINK",
            line.poLineId,
            "none",
            1,
            "exact poLineId",
            `Invoice line ${line.lineId} references unknown PO line ${line.poLineId}.`
          )
        );
        continue;
      }
    } else {
      const candidates = poBySku.get(line.sku) ?? [];
      if (candidates.length !== 1) {
        discrepancies.push(
          makeDiscrepancy(
            "UNMATCHED_INVOICE_LINE",
            line.lineId,
            "LINE_LINK",
            line.sku,
            candidates.length,
            candidates.length,
            "unique SKU",
            candidates.length === 0
              ? `Invoice line ${line.lineId} has SKU ${line.sku} with no PO line.`
              : `Invoice line ${line.lineId} has ambiguous SKU ${line.sku} (${candidates.length} PO lines).`
          )
        );
        continue;
      }
      target = candidates[0];
    }

    const linked = invoiceByPoLine.get(target.lineId) ?? [];
    linked.push(line);
    invoiceByPoLine.set(target.lineId, linked);
  }

  const lineResults: LineMatchResult[] = [];

  for (const po of poLines) {
    const lineDiscrepancies: InvoiceDiscrepancyRecord[] = [];
    const invoiceForLine = invoiceByPoLine.get(po.lineId) ?? [];
    const receiptForLine = grnByOrderLine.get(po.lineId) ?? [];
    const grnForLine =
      receiptForLine.length > 0 ? receiptForLine : (grnBySku.get(po.sku) ?? []);

    const acceptedQuantity = grnForLine.reduce(
      (sum, line) => sum + line.acceptedQuantity,
      0
    );
    const billedQuantity = invoiceForLine.reduce((sum, line) => sum + line.quantity, 0);
    const invoiceUnitPriceMinor = invoiceForLine[0]?.unitPriceMinor ?? null;

    if (invoiceForLine.length === 0) {
      lineDiscrepancies.push(
        makeDiscrepancy(
          "UNMATCHED_PO_LINE",
          po.lineId,
          "LINE_LINK",
          po.quantity,
          0,
          po.quantity,
          "exact line",
          `PO line ${po.lineId} has no matching invoice line.`
        )
      );
    }

    if (document.goodsReceiptId === null || grnForLine.length === 0) {
      lineDiscrepancies.push(
        makeDiscrepancy(
          "MISSING_RECEIPT",
          po.lineId,
          "RECEIPT",
          po.quantity,
          0,
          po.quantity,
          "receipt required",
          `PO line ${po.lineId} has no goods receipt line.`
        )
      );
    } else if (invoiceForLine.length > 0) {
      // Without an invoice line there is no billed quantity to compare; the
      // LINE_LINK exception already describes that case.
      const quantityPermitted = allowance(
        po.quantity,
        tolerances.quantity.absoluteUnits,
        tolerances.quantity.percentBps
      );
      if (outsideTolerance(po.quantity, billedQuantity, quantityPermitted)) {
        lineDiscrepancies.push(
          makeDiscrepancy(
            "QUANTITY_VARIANCE",
            po.lineId,
            "QUANTITY_VS_ORDER",
            po.quantity,
            billedQuantity,
            Math.abs(billedQuantity - po.quantity),
            quantityPermitted,
            `Invoiced quantity ${billedQuantity} differs from ordered quantity ${po.quantity}.`
          )
        );
      }

      const receiptPermitted = allowance(
        acceptedQuantity,
        tolerances.quantity.absoluteUnits,
        tolerances.quantity.percentBps
      );
      if (outsideTolerance(acceptedQuantity, billedQuantity, receiptPermitted)) {
        lineDiscrepancies.push(
          makeDiscrepancy(
            "QUANTITY_VARIANCE",
            po.lineId,
            "QUANTITY_VS_RECEIPT",
            acceptedQuantity,
            billedQuantity,
            Math.abs(billedQuantity - acceptedQuantity),
            receiptPermitted,
            `Invoiced quantity ${billedQuantity} differs from accepted quantity ${acceptedQuantity}.`
          )
        );
      }
    }

    const pricePermitted = allowance(
      po.unitPriceMinor,
      tolerances.price.absoluteMinorUnits,
      tolerances.price.percentBps
    );
    for (const line of invoiceForLine) {
      if (outsideTolerance(po.unitPriceMinor, line.unitPriceMinor, pricePermitted)) {
        lineDiscrepancies.push(
          makeDiscrepancy(
            "PRICE_VARIANCE",
            line.lineId,
            "PRICE_VS_ORDER",
            po.unitPriceMinor,
            line.unitPriceMinor,
            Math.abs(line.unitPriceMinor - po.unitPriceMinor),
            pricePermitted,
            `Invoice unit price ${line.unitPriceMinor} differs from PO unit price ${po.unitPriceMinor} minor units.`
          )
        );
      }
    }

    discrepancies.push(...lineDiscrepancies);
    lineResults.push({
      poLineId: po.lineId,
      invoiceLineId: invoiceForLine[0]?.lineId ?? null,
      sku: po.sku,
      orderedQuantity: po.quantity,
      acceptedQuantity,
      billedQuantity,
      poUnitPriceMinor: po.unitPriceMinor,
      invoiceUnitPriceMinor,
      status: statusFor(lineDiscrepancies),
    });
  }

  const summary = emptySummary();
  summary.poLineCount = poLines.length;
  summary.invoiceLineCount = invoiceLines.length;
  summary.grnLineCount = grnLines.length;
  summary.discrepancyCount = discrepancies.length;
  for (const line of lineResults) {
    summary.byStatus[line.status] += 1;
    if (line.status === "MATCHED") summary.matchedLineCount += 1;
  }

  const { poLines: _po, grnLines: _grn, invoiceLines: _invoice, ...snapshot } = document;
  void _po;
  void _grn;
  void _invoice;

  return {
    tenantId: document.tenantId,
    invoiceId: document.invoiceId,
    orderId: document.orderId,
    goodsReceiptId: document.goodsReceiptId,
    status: statusFor(discrepancies),
    fingerprint: fingerprintDocumentSet(document, tolerances),
    tolerances,
    lineResults,
    discrepancies,
    summary,
    document: snapshot,
  };
}
