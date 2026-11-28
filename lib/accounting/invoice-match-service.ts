import { runThreeWayMatch, type InvoiceLine, type OrderMatchGroup, type ToleranceRulesByTenant, type ThreeWayResult } from "@/lib/accounting/matching";

export type InvoiceMatchException = {
  invoiceId: string;
  orderId: string;
  productId: string;
  field: "QUANTITY" | "PRICE" | "EXPIRY";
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
    field: m.field,
    poValue: m.poValue,
    grnValue: m.grnValue,
    invoiceValue: m.invoiceValue,
    diff: m.diff,
    status: "OPEN",
  }));
  return {
    passed: result.passed,
    blockedOrders: result.blockedOrders,
    exceptions,
    status: result.passed ? "MATCHED" : "EXCEPTION",
  } as const;
}

export type InvoiceMatchComputation = ReturnType<typeof buildInvoiceMatchResult>;
