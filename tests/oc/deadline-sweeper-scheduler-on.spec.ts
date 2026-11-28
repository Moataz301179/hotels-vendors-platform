import { afterEach, describe, expect, it } from 'vitest';
import { runDeadlineSweeper } from '@/lib/alerts/deadline-sweeper';

const prev = { ...process.env };
afterEach(() => { process.env.HV_ALERT_SWEEPER_ENABLED = prev.HV_ALERT_SWEEPER_ENABLED; });

describe('OC deadline sweeper on-flag no duplicates', () => {
  it('creates no duplicate alerts when run repeatedly while flag on', async () => {
    process.env.HV_ALERT_SWEEPER_ENABLED = 'true';
    const now = new Date('2026-11-29T00:00:00.000Z');
    const old = new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString();
    const events = [{ eventId: 'ev1', type: 'order.created', orderId: 'ord1', hotelOrgId: 'h1', occurredAt: old }];
    const created: any[] = [];
    const db = {
      contractEvent: { findMany: async () => events },
      alertEscalation: {
        findFirst: async ({ where }: any) => created.find(c => c.windowKey === where.windowKey) || null,
        create: async ({ data }: any) => { created.push({ id: `a${created.length+1}`, ...data }); return data; },
      },
    };
    const r1 = await runDeadlineSweeper(db as any, { now });
    const r2 = await runDeadlineSweeper(db as any, { now });
    expect(r1.escalationsCreated).toBe(1);
    expect(r2.escalationsCreated).toBe(0);
    expect(created).toHaveLength(1);
  });
});
