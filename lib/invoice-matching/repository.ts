/**
 * Stream A — tenant-scoped repository for stored match records.
 *
 * The Prisma shape is structural so this module stays pure and testable while
 * the schema change remains unapplied on this branch. Every read is scoped by
 * the authenticated tenant supplied by the caller, never by client input.
 */

import {
  DISCREPANCY_REASONS,
  MATCH_STATUSES,
  type ExceptionSource,
  type InvoiceMatchStatus,
  type PayablesDocument,
  type PayablesSource,
  type StoredDiscrepancy,
} from "./types";

export interface StoredMatchRecord {
  id: string;
  tenantId: string;
  invoiceId: string;
  status: string;
  fingerprint: string;
  approvedForPayables: boolean;
  approvedAt: Date | string | null;
  summary: unknown;
  discrepancies?: StoredDiscrepancy[];
}

export interface PrismaLike {
  invoiceMatchRecord: {
    findMany(args: {
      where: Record<string, unknown>;
      include?: { discrepancies: true };
      orderBy?: Record<string, "asc" | "desc">;
    }): Promise<StoredMatchRecord[]>;
  };
}

export interface InvoiceMatchRepository {
  listApprovedMatched(tenantId: string): Promise<PayablesSource[]>;
  listExceptions(tenantId: string): Promise<ExceptionSource[]>;
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string") throw new Error(`Invalid stored match summary: ${field}`);
  return value;
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(`Invalid stored match summary: ${field}`);
  }
  return value;
}

function optionalString(value: unknown, field: string): string | null {
  if (value === null || value === undefined) return null;
  return requireString(value, field);
}

function parseDocument(summary: unknown): PayablesDocument {
  if (summary === null || typeof summary !== "object") {
    throw new Error("Invalid stored match summary: missing document");
  }
  const document = (summary as { document?: unknown }).document;
  if (document === null || typeof document !== "object") {
    throw new Error("Invalid stored match summary: missing document");
  }
  const value = document as Record<string, unknown>;
  return {
    tenantId: requireString(value.tenantId, "tenantId"),
    invoiceId: requireString(value.invoiceId, "invoiceId"),
    orderId: requireString(value.orderId, "orderId"),
    goodsReceiptId: optionalString(value.goodsReceiptId, "goodsReceiptId"),
    invoiceNumber: requireString(value.invoiceNumber, "invoiceNumber"),
    invoiceIssueDate: requireString(value.invoiceIssueDate, "invoiceIssueDate"),
    invoiceDueDate: optionalString(value.invoiceDueDate, "invoiceDueDate"),
    poNumber: requireString(value.poNumber, "poNumber"),
    grnNumber: optionalString(value.grnNumber, "grnNumber"),
    supplierName: requireString(value.supplierName, "supplierName"),
    supplierTaxId: optionalString(value.supplierTaxId, "supplierTaxId"),
    hotelName: requireString(value.hotelName, "hotelName"),
    hotelTaxId: optionalString(value.hotelTaxId, "hotelTaxId"),
    currency: requireString(value.currency, "currency"),
    subtotalMinor: requireNumber(value.subtotalMinor, "subtotalMinor"),
    taxMinor: requireNumber(value.taxMinor, "taxMinor"),
    totalMinor: requireNumber(value.totalMinor, "totalMinor"),
    netPayableMinor: requireNumber(value.netPayableMinor, "netPayableMinor"),
  };
}

function parseStatus(value: string): InvoiceMatchStatus {
  if (!MATCH_STATUSES.includes(value as InvoiceMatchStatus)) {
    throw new Error(`Invalid stored match status: ${value}`);
  }
  return value as InvoiceMatchStatus;
}

function parseReason(value: unknown): StoredDiscrepancy["reason"] {
  const reason = requireString(value, "discrepancy.reason");
  if (!DISCREPANCY_REASONS.includes(reason as StoredDiscrepancy["reason"])) {
    throw new Error(`Invalid stored discrepancy reason: ${reason}`);
  }
  return reason as StoredDiscrepancy["reason"];
}

function isoOrNull(value: Date | string | null): string | null {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function toPayablesSource(row: StoredMatchRecord): PayablesSource {
  return {
    matchRecordId: row.id,
    tenantId: row.tenantId,
    invoiceId: row.invoiceId,
    status: parseStatus(row.status),
    fingerprint: requireString(row.fingerprint, "fingerprint"),
    approvedForPayables: row.approvedForPayables === true,
    approvedAt: isoOrNull(row.approvedAt),
    document: parseDocument(row.summary),
  };
}

function toExceptionSource(row: StoredMatchRecord): ExceptionSource {
  return {
    ...toPayablesSource(row),
    discrepancies: (row.discrepancies ?? []).map((item) => ({
      reason: parseReason(item.reason),
      lineRef: requireString(item.lineRef, "discrepancy.lineRef"),
      field: requireString(item.field, "discrepancy.field"),
      expectedValue: String(item.expectedValue),
      actualValue: String(item.actualValue),
      delta: String(item.delta),
      tolerance: String(item.tolerance),
      message: requireString(item.message, "discrepancy.message"),
    })),
  };
}

function assertTenant(tenantId: string): void {
  if (!tenantId || typeof tenantId !== "string" || tenantId.length < 5) {
    throw new RangeError("A valid tenantId is required");
  }
}

export function createPrismaInvoiceMatchRepository(
  db: PrismaLike
): InvoiceMatchRepository {
  return {
    async listApprovedMatched(tenantId: string) {
      assertTenant(tenantId);
      const rows = await db.invoiceMatchRecord.findMany({
        where: { tenantId, status: "MATCHED", approvedForPayables: true },
        orderBy: { createdAt: "asc" },
      });
      return rows.map(toPayablesSource);
    },
    async listExceptions(tenantId: string) {
      assertTenant(tenantId);
      const rows = await db.invoiceMatchRecord.findMany({
        where: { tenantId, status: { not: "MATCHED" } },
        include: { discrepancies: true },
        orderBy: { createdAt: "asc" },
      });
      return rows.map(toExceptionSource);
    },
  };
}

export function createInMemoryInvoiceMatchRepository(
  rows: StoredMatchRecord[]
): InvoiceMatchRepository {
  return {
    async listApprovedMatched(tenantId: string) {
      assertTenant(tenantId);
      return rows
        .filter(
          (row) =>
            row.tenantId === tenantId &&
            row.status === "MATCHED" &&
            row.approvedForPayables === true
        )
        .map(toPayablesSource);
    },
    async listExceptions(tenantId: string) {
      assertTenant(tenantId);
      return rows
        .filter((row) => row.tenantId === tenantId && row.status !== "MATCHED")
        .map(toExceptionSource);
    },
  };
}
