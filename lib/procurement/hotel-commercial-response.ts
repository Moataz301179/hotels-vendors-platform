/** Hotel-facing projection: supplier delivery charges remain part of the quote. */
export function hotelCheckoutTotals(totals: { productSubtotal: number; deliveryFee: number | null; taxAmount: number | null; orderTotal: number }) {
  return { productSubtotal: totals.productSubtotal, deliveryFee: totals.deliveryFee, taxAmount: totals.taxAmount, orderTotal: totals.orderTotal };
}

export function hotelAcceptedOrder<T extends { supplierId: unknown; feeBase: unknown; appliedFeeRate: unknown; feeAmount: unknown }>(order: T) {
  const { supplierId, feeBase, appliedFeeRate, feeAmount, ...hotelOrder } = order;
  return hotelOrder;
}
