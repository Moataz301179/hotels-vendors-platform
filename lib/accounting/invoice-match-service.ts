import { runThreeWayMatch, type OrderMatchGroup, type ToleranceRulesByTenant, type ThreeWayResult } from "@/lib/accounting/matching";

export type InvoiceMatchField = "QUANTITY" | "PRICE" | "EXPIRY" | "TAX" | "REPEAT";

export type InvoiceMatchException = {
  invoiceId: string;
  orderId: string;
  productId: string;
  field: InvoiceMatchField;
  poValue: number | string;
  grnValue: number | string;
  invoiceValue: number | string;
  diff: number;
  status: "OPEN";
};

export function buildInvoiceMatchResult(params: {
  tenantId: string;
  invoiceId: string;
  groups: OrderMatchGroup[];
  toleranceRules: ToleranceRulesByTenant;
  poTaxAmount?: number;
  invoiceTaxAmount?: number;
  previousSubmissionKeys?: string[];
  submissionKey?: string;
}) {
  const result: ThreeWayResult = runThreeWayMatch({
    tenantId: params.tenantId,
    groups: params.groups,
    toleranceRules: params.toleranceRules,
  });
  const exceptions: InvoiceMatchException[] = result.mismatches.map((m) => ({
    invoiceId: params.invoiceId,
    orderId: m.orderId,
    productId: m.productId,
    field: m.field as InvoiceMatchField,
    poValue: m.poValue,
    grnValue: m.grnValue,
    invoiceValue: m.invoiceValue,
    diff: m.diff,
    status: "OPEN",
  }));

  const hasTax = typeof params.poTaxAmount === "number" && typeof params.invoiceTaxAmount === "number";
  if (hasTax && params.poTaxAmount !== params.invoiceTaxAmount) {
    const orderId = params.groups[0]?.orderId ?? "UNKNOWN_ORDER";
    exceptions.push({
      invoiceId: params.invoiceId,
      orderId,
      productId: params.groups[0]?.poLines[0]?.productId ?? "UNKNOWN_PRODUCT",
      field: "TAX",
      poValue: params.poTaxAmount!,
      grnValue: 0,
      invoiceValue: params.invoiceTaxAmount!,
      diff: Math.abs(params.poTaxAmount! - params.invoiceTaxAmount!),
      status: "OPEN",
    });
  }

  if (params.submissionKey && (params.previousSubmissionKeys ?? []).includes(params.submissionKey)) {
    const orderId = params.groups[0]?.orderId ?? "UNKNOWN_ORDER";
    exceptions.push({
      invoiceId: params.invoiceId,
      orderId,
      productId: params.groups[0]?.poLines[0]?.productId ?? "UNKNOWN_PRODUCT",
      field: "REPEAT",
      poValue: params.submissionKey,
      grnValue: "PRIOR_SUBMISSION",
      invoiceValue: params.submissionKey,
      diff: 1,
      status: "OPEN",
    });
  }

  const blockedOrders = Array.from(new Set([...result.blockedOrders, ...exceptions.filter(e => e.field === "TAX" || e.field === "REPEAT").map(e => e.orderId)]));
  const passed = exceptions.length === 0;
  return {
    passed,
    blockedOrders,
    exceptions,
    status: passed ? "MATCHED" : "EXCEPTION",
  } as const;
}

export type InvoiceMatchComputation = ReturnType<typeof buildInvoiceMatchResult>;
