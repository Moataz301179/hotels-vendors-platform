/**
 * Solver Layer — quote candidate inputs.
 *
 * The solver's matrix expects one row per candidate with the credit-basis
 * merchandise cost, the delivery, the tax, the factorable flag and the
 * resolved buffer. This adapter takes the stored ProcurementQuote rows (which
 * already carry creditPrice, cashPrice, bufferRateBps and
 * supplierConfirmedConversion on the quote record) and maps them into the
 * solver row input without changing how quotes are priced or stored.
 */
import type { MatrixRowInput, DnaCategory } from "./matrix";
import { costBreakdown, type CostBreakdown } from "@/lib/procurement/pre-spend";

export interface QuoteCandidateInput {
  id: string;
  tenantId: string;
  supplierId: string;
  productId: string | null;
  productSku: string | null;
  dnaCategory: DnaCategory;
  productCategory: MatrixRowInput["productCategory"];
  unitPrice: string | number;
  quantity: number;
  deliveryFee: string | number | null;
  taxAmount: string | number | null;
  creditPrice: string | number | null;
  cashPrice: string | number | null;
  bufferRateBps: number;
  supplierConfirmedConversion: boolean;
  factorable: boolean;
  resolvedBufferBps: number | null;
  capacity?: number | null;
  etaCleared?: boolean;
}

export interface QuoteCandidateMatrixRow extends MatrixRowInput {
  quoteId: string;
  supplierId: string;
  /** Landed-cost breakdown for the solver to compare on. */
  landedCost: CostBreakdown;
}

/**
 * Map one stored quote into the solver-matrix input. The cost is the
 * credit-basis merchandise subtotal (unitPrice × quantity), not the cash
 * price — the solver compares on the hotel's commercial value.
 */
export function toQuoteCandidateMatrixRow(q: QuoteCandidateInput, publisherSlug: string): QuoteCandidateMatrixRow {
  const landed = costBreakdown({
    unitPrice: q.unitPrice,
    quantity: q.quantity,
    deliveryFee: q.deliveryFee ?? undefined,
    taxAmount: q.taxAmount ?? undefined,
  });
  return {
    tenantId: q.tenantId,
    supplierKey: q.supplierId,
    productId: q.productId ?? "",
    productSku: q.productSku ?? "",
    dnaCategory: q.dnaCategory,
    productCategory: q.productCategory,
    capacity: q.capacity ?? null,
    cost: landed.productCost != null ? landed.productCost.toFixed(2) : null,
    factorable: q.factorable,
    resolvedBufferBps: q.resolvedBufferBps,
    etaCleared: q.etaCleared ?? false,
    quoteId: q.id,
    supplierId: q.supplierId,
    landedCost: landed,
  };
}
