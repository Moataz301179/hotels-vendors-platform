/**
 * Stream A — invoice matching types.
 *
 * Money is represented as integer minor units (EGP cents) so comparisons and
 * exports are exact. No wall-clock value participates in a match fingerprint.
 */

export const ENGINE_VERSION = "invoice-matching.v1";

export const MATCH_STATUSES = [
  "MATCHED",
  "PRICE_VARIANCE",
  "QUANTITY_VARIANCE",
  "MISSING_RECEIPT",
  "UNMATCHED_LINE",
] as const;
export type InvoiceMatchStatus = (typeof MATCH_STATUSES)[number];

export const DISCREPANCY_REASONS = [
  "UNMATCHED_INVOICE_LINE",
  "UNMATCHED_PO_LINE",
  "MISSING_RECEIPT",
  "QUANTITY_VARIANCE",
  "PRICE_VARIANCE",
] as const;
export type InvoiceDiscrepancyReason = (typeof DISCREPANCY_REASONS)[number];

export const DISCREPANCY_FIELDS = [
  "LINE_LINK",
  "RECEIPT",
  "QUANTITY_VS_ORDER",
  "QUANTITY_VS_RECEIPT",
  "PRICE_VS_ORDER",
] as const;
export type DiscrepancyField = (typeof DISCREPANCY_FIELDS)[number];

export interface QuantityTolerance {
  absoluteUnits: number;
  percentBps: number;
}

export interface PriceTolerance {
  absoluteMinorUnits: number;
  percentBps: number;
}

export interface MatchTolerances {
  quantity: QuantityTolerance;
  price: PriceTolerance;
}

export const DEFAULT_TOLERANCES: MatchTolerances = {
  quantity: { absoluteUnits: 0, percentBps: 0 },
  price: { absoluteMinorUnits: 0, percentBps: 25 },
};

export interface PoLineInput {
  lineId: string;
  sku: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface GrnLineInput {
  lineId: string;
  orderLineId: string | null;
  sku: string;
  acceptedQuantity: number;
}

export interface InvoiceLineInput {
  lineId: string;
  poLineId: string | null;
  sku: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface MatchDocument {
  tenantId: string;
  invoiceId: string;
  orderId: string;
  goodsReceiptId: string | null;
  invoiceNumber: string;
  invoiceIssueDate: string;
  invoiceDueDate: string | null;
  poNumber: string;
  grnNumber: string | null;
  supplierName: string;
  supplierTaxId: string | null;
  hotelName: string;
  hotelTaxId: string | null;
  currency: string;
  subtotalMinor: number;
  taxMinor: number;
  totalMinor: number;
  netPayableMinor: number;
  poLines: PoLineInput[];
  grnLines: GrnLineInput[];
  invoiceLines: InvoiceLineInput[];
}

/** The payables-relevant snapshot, stored with the match record. */
export type PayablesDocument = Omit<
  MatchDocument,
  "poLines" | "grnLines" | "invoiceLines"
>;

export interface InvoiceDiscrepancyRecord {
  reason: InvoiceDiscrepancyReason;
  lineRef: string;
  field: DiscrepancyField;
  expectedValue: number | string;
  actualValue: number | string;
  delta: number;
  tolerance: number | string;
  message: string;
}

export interface LineMatchResult {
  poLineId: string;
  invoiceLineId: string | null;
  sku: string;
  orderedQuantity: number;
  acceptedQuantity: number;
  billedQuantity: number;
  poUnitPriceMinor: number;
  invoiceUnitPriceMinor: number | null;
  status: InvoiceMatchStatus;
}

export interface MatchSummary {
  poLineCount: number;
  invoiceLineCount: number;
  grnLineCount: number;
  matchedLineCount: number;
  discrepancyCount: number;
  byStatus: Record<InvoiceMatchStatus, number>;
}

export interface InvoiceMatchResult {
  tenantId: string;
  invoiceId: string;
  orderId: string;
  goodsReceiptId: string | null;
  status: InvoiceMatchStatus;
  fingerprint: string;
  tolerances: MatchTolerances;
  lineResults: LineMatchResult[];
  discrepancies: InvoiceDiscrepancyRecord[];
  summary: MatchSummary;
  document: PayablesDocument;
}

export interface PayablesSource {
  matchRecordId: string;
  tenantId: string;
  invoiceId: string;
  status: InvoiceMatchStatus;
  fingerprint: string;
  approvedForPayables: boolean;
  approvedAt: string | null;
  document: PayablesDocument;
}

export interface StoredDiscrepancy {
  reason: InvoiceDiscrepancyReason;
  lineRef: string;
  field: string;
  expectedValue: string;
  actualValue: string;
  delta: string;
  tolerance: string;
  message: string;
}

export interface ExceptionSource extends PayablesSource {
  discrepancies: StoredDiscrepancy[];
}

export interface PayablesExportRow {
  tenantId: string;
  invoiceNumber: string;
  invoiceIssueDate: string;
  invoiceDueDate: string;
  supplierName: string;
  supplierTaxId: string;
  hotelName: string;
  hotelTaxId: string;
  currency: string;
  poNumber: string;
  grnNumber: string;
  subtotalMinor: string;
  taxMinor: string;
  totalMinor: string;
  netPayableMinor: string;
  matchFingerprint: string;
  matchedAt: string;
}

export interface ExceptionReviewDiscrepancy {
  reason: string;
  lineRef: string;
  field: string;
  expectedValue: string;
  actualValue: string;
  delta: string;
  message: string;
}

export interface ExceptionReviewItem {
  invoiceNumber: string;
  invoiceId: string;
  poNumber: string;
  orderId: string;
  status: string;
  discrepancies: ExceptionReviewDiscrepancy[];
}
