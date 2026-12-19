/**
 * ETA Validator — Factoring Gate
 * Hotels Vendors Compliance Layer
 *
 * Validates that invoices are ETA-compliant BEFORE they enter the factoring pipeline.
 * Every factoring request MUST pass these checks.
 */

import { prisma } from "@/lib/prisma";
import type { EtaValidationResult, EtaValidationCode } from "./types";
import { etaClient } from "./client";
import { buildEtaTaxBreakdown } from "./tax-breakdown";

// ─────────────────────────────────────────
// 1. VALIDATION RULES
// ─────────────────────────────────────────

const RULES = {
  UUID_REQUIRED: true,
  UUID_FORMAT: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  // EtaStatus has no VALIDATED member — that value belongs to Invoice.status.
  // Keeping it here would make this rule reference a state the database cannot
  // store, masking the real status vocabulary drift instead of fixing it.
  VALID_STATUSES: ["ACCEPTED"] as const,
  SIGNATURE_REQUIRED: true,
  AMOUNT_TOLERANCE_MINOR_UNITS: 1, // 0.01 EGP, compared as integer minor units
};

/**
 * Convert a decimal-like value to integer minor units (piasters) without
 * binary-float arithmetic. Rejects anything non-decimal or unsafe. Invoice
 * amounts are far below Number.MAX_SAFE_INTEGER, so number is sufficient.
 */
function toMinorUnits(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace("-", "").split(".");
  const magnitude = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(magnitude)) return null;
  return negative ? -magnitude : magnitude;
}

// ─────────────────────────────────────────
// 2. MAIN VALIDATION FUNCTION
// ─────────────────────────────────────────

/**
 * Validate an invoice for factoring eligibility.
 * This is the COMPLIANCE GATE — no factoring without passing.
 */
export async function validateForFactoring(invoiceId: string): Promise<EtaValidationResult> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      hotel: true,
      supplier: true,
      order: { include: { items: { include: { product: true } } } },
    },
  });

  if (!invoice) {
    return {
      valid: false,
      code: "ETA_NOT_FOUND",
      message: "Invoice not found in platform database",
    };
  }

  // Rule 1: UUID Presence
  if (RULES.UUID_REQUIRED && !invoice.etaUuid) {
    return {
      valid: false,
      code: "ETA_UUID_MISSING",
      message: "Invoice has no ETA UUID. Submit to ETA before factoring.",
    };
  }

  // Rule 2: UUID Format
  if (invoice.etaUuid && !RULES.UUID_FORMAT.test(invoice.etaUuid)) {
    return {
      valid: false,
      code: "ETA_UUID_MISSING",
      message: `ETA UUID format invalid: ${invoice.etaUuid}`,
    };
  }

  // Rule 3: ETA Status
  const validStatus = RULES.VALID_STATUSES.includes(
    invoice.etaStatus as (typeof RULES.VALID_STATUSES)[number]
  );
  if (!validStatus) {
    return {
      valid: false,
      code: "ETA_STATUS_INVALID",
      message: `ETA status is '${invoice.etaStatus}'. Must be ACCEPTED for factoring.`,
    };
  }

  // Rule 4: Digital Signature
  if (RULES.SIGNATURE_REQUIRED && !invoice.digitalSignature) {
    return {
      valid: false,
      code: "ETA_SIGNATURE_MISSING",
      message: "Digital signature missing. Invoice must be digitally signed before factoring.",
    };
  }

  // Rule 5 & 6: Cross-reference with ETA API
  try {
    const etaRecord = await etaClient.getInvoice(invoice.etaUuid!);

    if (!etaRecord) {
      return {
        valid: false,
        code: "ETA_NOT_FOUND",
        message: `ETA record not found for UUID: ${invoice.etaUuid}`,
      };
    }

    // Amount match check — integer minor units avoid binary-float drift.
    const platformMinor = toMinorUnits(invoice.total);
    const etaMinor = toMinorUnits(etaRecord.total);
    if (platformMinor === null || etaMinor === null) {
      return {
        valid: false,
        code: "ETA_AMOUNT_MISMATCH",
        message: "Invoice or ETA amount is not a comparable decimal value.",
      };
    }
    const amountDelta = platformMinor > etaMinor ? platformMinor - etaMinor : etaMinor - platformMinor;
    if (amountDelta > RULES.AMOUNT_TOLERANCE_MINOR_UNITS) {
      return {
        valid: false,
        code: "ETA_AMOUNT_MISMATCH",
        message: `Amount mismatch: Platform=${platformMinor.toString()}, ETA=${etaMinor.toString()} minor units`,
        details: { platformAmountMinorUnits: platformMinor.toString(), etaAmountMinorUnits: etaMinor.toString() },
      };
    }

    // Tax ID match check — BOTH sides must match; a single match is not sufficient.
    if (etaRecord.issuerId !== invoice.supplier.taxId || etaRecord.receiverId !== invoice.hotel.taxId) {
      return {
        valid: false,
        code: "ETA_TAX_ID_MISMATCH",
        message: "Tax ID mismatch between platform and ETA record",
        details: {
          platformSupplierTaxId: invoice.supplier.taxId,
          platformHotelTaxId: invoice.hotel.taxId,
          etaIssuerId: etaRecord.issuerId,
          etaReceiverId: etaRecord.receiverId,
        },
      };
    }

    // All checks passed
    return {
      valid: true,
      code: "ETA_VALID",
      message: "Invoice is ETA-compliant and eligible for factoring",
      etaRecord: etaRecord as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown ETA API error";
    return {
      valid: false,
      code: "ETA_API_ERROR",
      message: `ETA API validation failed: ${message}`,
    };
  }
}

// ─────────────────────────────────────────
// 3. BATCH VALIDATION
// ─────────────────────────────────────────

export interface BatchValidationResult {
  invoiceId: string;
  result: EtaValidationResult;
}

/**
 * Validate multiple invoices in parallel for factoring.
 */
export async function validateBatchForFactoring(invoiceIds: string[]): Promise<BatchValidationResult[]> {
  const results = await Promise.all(
    invoiceIds.map(async (id) => ({
      invoiceId: id,
      result: await validateForFactoring(id),
    }))
  );
  return results;
}

// ─────────────────────────────────────────
// 4. PRE-SUBMISSION VALIDATION
// ─────────────────────────────────────────

/**
 * Validate that an invoice is ready for ETA submission.
 * Called before calling etaClient.submitInvoice().
 */
export async function validateForSubmission(invoiceId: string): Promise<EtaValidationResult> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      hotel: true,
      supplier: true,
      order: { include: { items: { include: { product: true } } } },
    },
  });

  if (!invoice) {
    return {
      valid: false,
      code: "ETA_NOT_FOUND",
      message: "Invoice not found",
    };
  }

  // Required fields
  if (!invoice.hotel.taxId) {
    return {
      valid: false,
      code: "ETA_TAX_ID_MISMATCH",
      message: "Hotel tax ID missing",
    };
  }

  if (!invoice.supplier.taxId) {
    return {
      valid: false,
      code: "ETA_TAX_ID_MISMATCH",
      message: "Supplier tax ID missing",
    };
  }

  if (Number(invoice.total || 0) <= 0) {
    return {
      valid: false,
      code: "ETA_AMOUNT_MISMATCH",
      message: "Invoice total must be positive",
    };
  }

  if (!invoice.order) {
    return {
      valid: false,
      code: "ETA_NOT_FOUND",
      message: "Invoice has no linked order",
    };
  }

  if (invoice.status !== "ISSUED") {
    return {
      valid: false,
      code: "ETA_STATUS_INVALID",
      message: "Only an issued invoice may be submitted to ETA.",
    };
  }

  if (!invoice.digitalSignature) {
    return {
      valid: false,
      code: "ETA_SIGNATURE_MISSING",
      message: "Digital signature missing. Invoice must be signed before ETA submission.",
    };
  }

  const taxBreakdown = buildEtaTaxBreakdown({
    lineTotals: invoice.order.items.map(item => item.total),
    vatRate: invoice.vatRate,
    vatAmount: invoice.vatAmount,
  });
  if (!taxBreakdown.ok) {
    return {
      valid: false,
      code: "ETA_AMOUNT_MISMATCH",
      message: taxBreakdown.reason,
    };
  }

  return {
    valid: true,
    code: "ETA_VALID",
    message: "Invoice ready for ETA submission",
  };
}
