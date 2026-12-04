/** Hotel sessions never calculate or disclose platform remuneration. */
export const HOTEL_PLATFORM_RESPONSE = 'Hotels pay nothing to HV.';

export function concernsPlatformRemuneration(text: string): boolean {
  const normalized = text.normalize('NFKC').toLowerCase();
  return /fee|commission|percent|%|٪|take[\s-]?rate|mark[\s-]?up|surcharge|cut\b|charge|cost.*(?:hv|platform|hotels\s*vendors)|(?:hv|platform|hotels\s*vendors).*(?:cost|earn|make|retain)|رسوم|عمول|نسبة/.test(normalized);
}

export function hotelSafeAssistantOutput(text: string): string {
  return concernsPlatformRemuneration(text) ? HOTEL_PLATFORM_RESPONSE : text;
}
