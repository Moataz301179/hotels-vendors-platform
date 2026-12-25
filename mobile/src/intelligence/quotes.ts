export type RecordedQuote = {
  reference: string;
  unitPrice: number | string;
  currency: string;
  quantity?: number;
  deliveryFee?: number | string;
  taxAmount?: number | string;
  leadTimeDays?: number | null;
  productName?: string | null;
  totalCost?: number | null;
  totalCostState?: "KNOWN" | "INCOMPLETE";
};

/** Displays a recorded total only when the server marked it KNOWN; never derives or estimates one. */
export function recordedTotalCost(quote: Pick<RecordedQuote, "totalCost" | "totalCostState">): number | null {
  return quote.totalCostState === "KNOWN" && typeof quote.totalCost === "number" && Number.isFinite(quote.totalCost)
    ? quote.totalCost
    : null;
}

export type QuoteSpan = {
  count: number;
  low: { reference: string; unitPrice: number; currency: string };
  high: { reference: string; unitPrice: number; currency: string };
};

/** Lowest and highest recorded unit prices. Values come only from the loaded quotes. */
export function recordedQuoteSpan(quotes: readonly RecordedQuote[]): QuoteSpan | null {
  const ranked = quotes.flatMap((quote) => {
    const unitPrice = typeof quote.unitPrice === "number" ? quote.unitPrice : Number(quote.unitPrice);
    if (!Number.isFinite(unitPrice)) return [];
    return [{ reference: quote.reference, unitPrice, currency: quote.currency }];
  }).sort((left, right) => left.unitPrice - right.unitPrice);
  const low = ranked[0];
  const high = ranked[ranked.length - 1];
  if (!low || !high) return null;
  return { count: ranked.length, low, high };
}
