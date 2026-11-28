import crypto from 'node:crypto';

export const CONTRACT_EVENT_TYPES = [
  'order.created',
  'po.approved',
  'po.sent',
  'carrier.assigned',
  'carrier.reassigned',
  'delivery.proof_confirmed',
  'goods.received',
  'invoice.matched',
  'invoice.disputed',
] as const;

export type ContractEventType = (typeof CONTRACT_EVENT_TYPES)[number];

export type ContractEventPayload = {
  orderNetPiastres: number;
  vatPiastres: number;
  grossPiastres: number;
  carrierPayoutPiastres?: number | null;
  currency: 'EGP';
  [key: string]: unknown;
};

export type ContractEvent = {
  eventId: string;
  version: 1;
  type: ContractEventType;
  orderId: string;
  hotelOrgId: string;
  supplierOrgId: string;
  carrierOrgId: string | null;
  actorRole: string;
  occurredAt: string;
  payload: ContractEventPayload;
};

export function decimalToPiastres(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0;
  const raw = typeof value === 'number' ? value.toString() : String(value).trim();
  const negative = raw.startsWith('-');
  const abs = negative ? raw.slice(1) : raw;
  if (!/^\d+(\.\d+)?$/.test(abs)) throw new Error(`INVALID_DECIMAL:${value}`);
  const [intPart, fracPart = ''] = abs.split('.');
  const frac = (fracPart + '000').slice(0, 3); // 3rd decimal for half-up rounding
  const base = BigInt(intPart) * BigInt(100) + BigInt(frac.slice(0, 2));
  const roundDigit = Number(frac[2]);
  const rounded = base + (roundDigit >= 5 ? BigInt(1) : BigInt(0));
  const signed = negative ? -rounded : rounded;
  const n = Number(signed);
  if (!Number.isSafeInteger(n)) throw new Error(`PIASTRES_OUT_OF_RANGE:${value}`);
  return n;
}

export function buildPiastrePayload(input: {
  net: string | number | null | undefined;
  vat: string | number | null | undefined;
  gross: string | number | null | undefined;
  carrierPayout?: string | number | null | undefined;
  currency?: 'EGP';
}): ContractEventPayload {
  return {
    orderNetPiastres: decimalToPiastres(input.net),
    vatPiastres: decimalToPiastres(input.vat),
    grossPiastres: decimalToPiastres(input.gross),
    carrierPayoutPiastres: input.carrierPayout === undefined ? null : decimalToPiastres(input.carrierPayout),
    currency: input.currency ?? 'EGP',
  };
}

export function createContractEvent(input: Omit<ContractEvent, 'eventId' | 'version' | 'occurredAt'> & { eventId?: string; occurredAt?: Date | string }): ContractEvent {
  return {
    eventId: input.eventId ?? crypto.randomUUID(),
    version: 1,
    type: input.type,
    orderId: input.orderId,
    hotelOrgId: input.hotelOrgId,
    supplierOrgId: input.supplierOrgId,
    carrierOrgId: input.carrierOrgId ?? null,
    actorRole: input.actorRole,
    occurredAt: typeof input.occurredAt === 'string' ? input.occurredAt : (input.occurredAt ?? new Date()).toISOString(),
    payload: input.payload,
  };
}
