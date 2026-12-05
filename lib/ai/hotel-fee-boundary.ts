/** Hotel sessions never calculate or disclose platform remuneration. */
export const HOTEL_PLATFORM_RESPONSE = 'Hotels pay nothing to HV.';

export function concernsPlatformRemuneration(text: string): boolean {
  const normalized = text.normalize('NFKC').toLowerCase();
  // Fee and commission terms only. A bare percentage sign is ordinary business
  // language (VAT, discounts, tax), so it must not be treated as a fee question.
  return /fee|commission|take[\s-]?rate|mark[\s-]?up|surcharge|cut\b|charge|cost.*(?:hv|platform|hotels\s*vendors)|(?:hv|platform|hotels\s*vendors).*(?:cost|earn|make|retain|keep)|رسوم|عمول/.test(normalized);
}

export function hotelSafeAssistantOutput(text: string): string {
  return concernsPlatformRemuneration(text) ? HOTEL_PLATFORM_RESPONSE : text;
}
