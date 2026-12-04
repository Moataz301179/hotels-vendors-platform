export type RequestListProduct = {
  id: string;
  name: string;
  sku: string;
  unitOfMeasure: string;
};

export type RequestListItem = RequestListProduct & { quantity: number; idempotencyKey?: string };

export function addProductToRequestList(items: RequestListItem[], product: RequestListProduct, quantity: number): RequestListItem[] {
  const safeQuantity = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
  const existing = items.find((item) => item.id === product.id);
  return existing
    ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + safeQuantity, idempotencyKey: undefined } : item)
    : [...items, { ...product, quantity: safeQuantity }];
}

export function setRequestListQuantity(items: RequestListItem[], productId: string, quantity: number): RequestListItem[] {
  if (!Number.isInteger(quantity) || quantity <= 0) return items.filter((item) => item.id !== productId);
  return items.map((item) => item.id === productId ? { ...item, quantity, idempotencyKey: undefined } : item);
}

export function removeRecordedRequestListItems(items: RequestListItem[], productIds: string[]): RequestListItem[] {
  const recordedProductIds = new Set(productIds);
  return items.filter((item) => !recordedProductIds.has(item.id));
}

export const REQUEST_LIST_STORAGE_KEY = 'hv.request-list.v1';

/** The sourcing list the hotel console and the basket page share. Product id, display fields and quantity only. */
export function readRequestList(): RequestListItem[] {
  try {
    const raw = window.localStorage.getItem(REQUEST_LIST_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry) => {
      const item = entry as Partial<RequestListItem>;
      if (typeof item?.id !== 'string' || !item.id || typeof item.name !== 'string' || typeof item.sku !== 'string' || typeof item.unitOfMeasure !== 'string') return [];
      const quantity = Number.isInteger(item.quantity) && (item.quantity as number) > 0 ? (item.quantity as number) : 1;
      return [{ id: item.id, name: item.name, sku: item.sku, unitOfMeasure: item.unitOfMeasure, quantity, idempotencyKey: typeof item.idempotencyKey === 'string' ? item.idempotencyKey : undefined }];
    });
  } catch {
    return [];
  }
}

export function persistRequestList(items: RequestListItem[]): void {
  try {
    window.localStorage.setItem(REQUEST_LIST_STORAGE_KEY, JSON.stringify(items.map(({ id, name, sku, unitOfMeasure, quantity, idempotencyKey }) => ({ id, name, sku, unitOfMeasure, quantity, idempotencyKey }))));
  } catch {
    /* storage unavailable: the list still works for this page view */
  }
}
