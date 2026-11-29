/**
 * Stream A — read-only exception review view model.
 *
 * The caller receives only real exception documents. There are no placeholder
 * rows: an empty input produces an empty list and the screen says so plainly.
 */

import type { ExceptionReviewItem, ExceptionSource } from "./types";

export function buildExceptionReview(
  sources: ExceptionSource[]
): ExceptionReviewItem[] {
  return sources
    .filter((source) => source.status !== "MATCHED")
    .slice()
    .sort((left, right) =>
      left.document.invoiceNumber.localeCompare(right.document.invoiceNumber)
    )
    .map((source) => ({
      invoiceNumber: source.document.invoiceNumber,
      invoiceId: source.invoiceId,
      poNumber: source.document.poNumber,
      orderId: source.document.orderId,
      status: source.status,
      discrepancies: source.discrepancies.slice().map((item) => ({
        reason: item.reason,
        lineRef: item.lineRef,
        field: item.field,
        expectedValue: item.expectedValue,
        actualValue: item.actualValue,
        delta: item.delta,
        message: item.message,
      })),
    }));
}
