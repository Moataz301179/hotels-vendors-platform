/**
 * Payment-guarantee evidence gate (G10).
 *
 * G10 states that no order may reach CONFIRMED / IN_TRANSIT / DELIVERED without
 * `paymentGuaranteed = true`. That flag must never be assertable from a client
 * boolean. Before the flag can be written, this service proves that a
 * tenant-bound, ETA-cleared invoice exists for the exact order, that its amount
 * and currency match the order, and that the verifier supplied a concrete
 * reference for the instrument they independently checked.
 *
 * This module performs NO money movement and makes NO credit decision. It is a
 * read-only evidence check; the licensed funder/PSP remains the source of truth
 * for actual payment and underwriting.
 */

import { prisma } from "@/lib/prisma";

export type GuaranteeMethod = "FACTORING" | "DEPOSIT" | "SPLIT" | "DIRECT";

export type EvidenceVerification =
  | {
      ok: true;
      etaValidated: true;
      invoiceId: string;
      etaUuid: string;
      referenceCode: string;
      method: GuaranteeMethod;
    }
  | { ok: false; code: string; message: string };

/** Convert a decimal-like Prisma value to integer minor units without floats. */
function decimalToMinor(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  const negative = text.startsWith("-");
  const [whole, fraction = ""] = text.replace("-", "").split(".");
  const magnitude = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  if (!Number.isSafeInteger(magnitude)) return null;
  return negative ? -magnitude : magnitude;
}

export async function verifyGuaranteeEvidence(args: {
  orderId: string;
  tenantId: string;
  method: GuaranteeMethod;
  referenceCode: string;
}): Promise<EvidenceVerification> {
  const referenceCode = typeof args.referenceCode === "string" ? args.referenceCode.trim() : "";
  if (referenceCode.length < 4 || referenceCode.length > 120) {
    return {
      ok: false,
      code: "GUARANTEE_REFERENCE_REQUIRED",
      message: "A verifier reference (4-120 characters) for the checked instrument is required.",
    };
  }

  const order = await prisma.order.findFirst({
    where: { id: args.orderId, tenantId: args.tenantId, deletedAt: null },
    select: { id: true, total: true, currency: true },
  });
  if (!order) {
    return { ok: false, code: "ORDER_NOT_FOUND", message: "Order not found in this hotel tenant." };
  }

  // Same clearance definition used by the order state-machine gate: an
  // ETA-accepted, digitally signed invoice bound to this exact order/tenant.
  const invoice = await prisma.invoice.findFirst({
    where: {
      orderId: args.orderId,
      tenantId: args.tenantId,
      deletedAt: null,
      etaStatus: "ACCEPTED",
      etaUuid: { not: null },
      digitalSignature: { not: null },
    },
    select: { id: true, etaUuid: true, total: true, currency: true },
    orderBy: { issueDate: "desc" },
  });
  if (!invoice || !invoice.etaUuid) {
    return {
      ok: false,
      code: "ETA_CLEARANCE_REQUIRED",
      message: "An ETA-accepted, digitally signed invoice is required before a guarantee can be recorded.",
    };
  }

  if (invoice.currency !== order.currency) {
    return {
      ok: false,
      code: "GUARANTEE_CURRENCY_MISMATCH",
      message: "The ETA-cleared invoice currency does not match the order currency.",
    };
  }

  const orderMinor = decimalToMinor(order.total);
  const invoiceMinor = decimalToMinor(invoice.total);
  if (orderMinor === null || invoiceMinor === null) {
    return {
      ok: false,
      code: "GUARANTEE_AMOUNT_UNREADABLE",
      message: "The order or invoice amount is not a comparable decimal value.",
    };
  }
  if (Math.abs(orderMinor - invoiceMinor) > 1) {
    return {
      ok: false,
      code: "GUARANTEE_AMOUNT_MISMATCH",
      message: "The ETA-cleared invoice amount does not match the order amount (tolerance 0.01).",
    };
  }

  return {
    ok: true,
    etaValidated: true,
    invoiceId: invoice.id,
    etaUuid: invoice.etaUuid,
    referenceCode,
    method: args.method,
  };
}
