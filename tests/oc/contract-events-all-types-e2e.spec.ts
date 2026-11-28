import { describe, expect, it } from 'vitest';
import { CONTRACT_EVENT_TYPES, createContractEvent } from '@/lib/events';
import { emitContractEvent } from '@/lib/events/emit-contract-event';

describe('OC contract events - all 9 required types', () => {
  it('emits all required contract event types with required envelope fields', async () => {
    const store: any[] = [];
    const db = {
      contractEvent: {
        create: async ({ data }: any) => {
          if (store.some((e) => e.eventId === data.eventId)) {
            const err: any = new Error('dup'); err.code = 'P2002'; throw err;
          }
          store.push(data); return data;
        },
      },
    };
    const base = {
      orderId: 'ord_1',
      hotelOrgId: 'org_h',
      supplierOrgId: 'org_s',
      carrierOrgId: 'org_c',
      actorRole: 'ADMIN',
      occurredAt: '2026-11-29T00:00:00.000Z',
    } as const;
    const money = { orderNetPiastres: 10000, vatPiastres: 1400, grossPiastres: 11400, carrierPayoutPiastres: 500, currency: 'EGP' as const };
    const payloads: any[] = [
      { ...base, type: 'order.created', payload: { ...money } },
      { ...base, type: 'po.approved', payload: { ...money, approvedAt: base.occurredAt } },
      { ...base, type: 'po.sent', payload: { ...money, sentAt: base.occurredAt } },
      { ...base, type: 'carrier.assigned', payload: { ...money, carrierId: 'car_1' } },
      { ...base, type: 'carrier.reassigned', payload: { ...money, fromCarrierId: 'car_1', toCarrierId: 'car_2', reason: 'test' } },
      { ...base, type: 'delivery.proof_confirmed', payload: { ...money, shipmentId: 'sh_1' } },
      { ...base, type: 'goods.received', payload: { ...money, receiptId: 'rc_1' } },
      { ...base, type: 'invoice.matched', payload: { ...money, invoiceId: 'inv_1', status: 'MATCHED' } },
      { ...base, carrierOrgId: null, actorRole: 'FINANCE', type: 'invoice.disputed', payload: { ...money, invoiceId: 'inv_1', reason: 'mismatch' } },
    ];

    let firstEventId = '';
    for (const p of payloads) {
      const ev = createContractEvent(p);
      if (!firstEventId) firstEventId = ev.eventId;
      const res = await emitContractEvent(db as any, ev);
      expect(res.inserted).toBe(true);
    }
    const again = await emitContractEvent(db as any, createContractEvent({ ...payloads[0], eventId: firstEventId }));
    expect(again.inserted).toBe(false);

    expect(store).toHaveLength(9);
    expect([...new Set(store.map(e => e.type))].sort()).toEqual([...CONTRACT_EVENT_TYPES].sort());
    for (const e of store) {
      expect(e.eventId).toMatch(/^[0-9a-f-]{36}$/i);
      expect(e.version).toBe(1);
      expect(e.orderId).toBe('ord_1');
      expect(e.hotelOrgId).toBe('org_h');
      expect(e.supplierOrgId).toBe('org_s');
      expect(['ADMIN','FINANCE']).toContain(e.actorRole);
      expect(new Date(e.occurredAt).toISOString()).toBe(new Date(e.occurredAt).toISOString());
      expect(typeof e.occurredAt === 'string' || e.occurredAt instanceof Date).toBe(true);
    }
    console.log('OC_CONTRACT_EVENTS_ALL_TYPES=' + JSON.stringify(store.map(({eventId,version,type,orderId,hotelOrgId,supplierOrgId,carrierOrgId,actorRole,occurredAt})=>({eventId,version,type,orderId,hotelOrgId,supplierOrgId,carrierOrgId,actorRole,occurredAt}))));
  });
});
