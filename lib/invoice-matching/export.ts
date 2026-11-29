/**
 * Stream A — payables file export.
 *
 * Produces CSV and JSON files from approved, matched records only. This is a
 * file generator: no accounting API, connector, or network call is involved.
 */

import { createHash } from "node:crypto";
import { MATCH_STATUSES, type PayablesExportRow, type PayablesSource } from "./types";

export const PAYABLES_EXPORT_SCHEMA_VERSION = "1.0";

export const PAYABLES_EXPORT_HEADER = [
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
] as const;

function qualify(source: PayablesSource): boolean {
  return (
    MATCH_STATUSES.includes(source.status) &&
    source.status === "MATCHED" &&
    source.approvedForPayables === true &&
    typeof source.document?.invoiceNumber === "string"
  );
}

export function toPayablesRow(source: PayablesSource): PayablesExportRow {
  const document = source.document;
  return {
    tenantId: document.tenantId,
    invoiceNumber: document.invoiceNumber,
    invoiceIssueDate: document.invoiceIssueDate,
    invoiceDueDate: document.invoiceDueDate ?? "",
    supplierName: document.supplierName,
    supplierTaxId: document.supplierTaxId ?? "",
    hotelName: document.hotelName,
    hotelTaxId: document.hotelTaxId ?? "",
    currency: document.currency,
    poNumber: document.poNumber,
    grnNumber: document.grnNumber ?? "",
    subtotalMinor: String(document.subtotalMinor),
    taxMinor: String(document.taxMinor),
    totalMinor: String(document.totalMinor),
    netPayableMinor: String(document.netPayableMinor),
    matchFingerprint: source.fingerprint,
    matchedAt: source.approvedAt ?? "",
  };
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function toPayablesCsv(rows: PayablesExportRow[]): string {
  const lines = [PAYABLES_EXPORT_HEADER.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.tenantId,
        row.invoiceNumber,
        row.invoiceIssueDate,
        row.invoiceDueDate,
        row.supplierName,
        row.supplierTaxId,
        row.hotelName,
        row.hotelTaxId,
        row.currency,
        row.poNumber,
        row.grnNumber,
        row.subtotalMinor,
        row.taxMinor,
        row.totalMinor,
        row.netPayableMinor,
        row.matchFingerprint,
        row.matchedAt,
      ]
        .map(csvCell)
        .join(",")
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export interface PayablesExport {
  schemaVersion: string;
  exportId: string;
  rowCount: number;
  rows: PayablesExportRow[];
  csv: string;
  json: string;
}

export function buildPayablesExport(
  sources: PayablesSource[],
  tenantId: string
): PayablesExport {
  if (!tenantId || typeof tenantId !== "string") {
    throw new RangeError("tenantId is required for payables export");
  }

  const eligibleByFingerprint = new Map<string, PayablesSource>();
  for (const source of sources) {
    if (source.tenantId === tenantId && qualify(source)) {
      // One match fingerprint is one payable invoice. Duplicate inputs must
      // never produce a second payment row.
      eligibleByFingerprint.set(source.fingerprint, source);
    }
  }
  const eligible = [...eligibleByFingerprint.values()].sort((left, right) =>
    left.fingerprint.localeCompare(right.fingerprint)
  );
  const rows = eligible.map(toPayablesRow);
  const fingerprints = eligible.map((source) => source.fingerprint).sort();
  const exportId = createHash("sha256")
    .update(`${PAYABLES_EXPORT_SCHEMA_VERSION}:${fingerprints.join("|")}`)
    .digest("hex");

  const payload = {
    schemaVersion: PAYABLES_EXPORT_SCHEMA_VERSION,
    exportId,
    rowCount: rows.length,
    rows,
  };

  return {
    ...payload,
    csv: toPayablesCsv(rows),
    json: JSON.stringify(payload, null, 2),
  };
}
