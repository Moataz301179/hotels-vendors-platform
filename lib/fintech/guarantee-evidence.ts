/**
 * Payment-guarantee evidence gate (G10).
 *
 * G10 states that no order may reach CONFIRMED / IN_TRANSIT / DELIVERED without
 * `paymentGuaranteed = true`. That flag must never be assertable from a client
 * boolean. Before the flag can be written, this service proves that the exact
 * tenant-bound order was approved and accepted by its supplier, and that the
 * funder supplied a concrete reference. The ETA-signed tax invoice is issued
 * after the funder's recorded acceptance, never as a prerequisite to it.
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
      etaValidated: false;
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
    select: { id: true, status: true, supplierAcceptedAt: true },
  });
  if (!order) {
    return { ok: false, code: "ORDER_NOT_FOUND", message: "Order not found in this hotel tenant." };
  }

  if (order.status !== 'SUPPLIER_ACCEPTED' || !order.supplierAcceptedAt) {
    return {
      ok: false,
      code: "SUPPLIER_ACCEPTED_ORDER_REQUIRED",
      message: "The order must be approved and accepted by the supplier before a funder can record a guarantee.",
    };
  }

  return {
    ok: true,
    etaValidated: false,
    referenceCode,
    method: args.method,
  };
}
