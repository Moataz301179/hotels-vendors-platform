import { describe, expect, it, vi, beforeEach } from 'vitest';

describe('OC Step 3 deadline sweeper', () => {
  beforeEach(() => { vi.resetAllMocks(); process.env.HV_ALERT_SWEEPER_ENABLED = 'false'; });

  it('emits/escalates a missed deadline when enabled', async () => {
    process.env.HV_ALERT_SWEEPER_ENABLED = 'true';
    const { runDeadlineSweeper } = await import('@/lib/alerts/deadline-sweeper');
    const now = new Date('2026-11-28T12:00:00Z');
    const tx: any = {
      contractEvent: {
        findMany: vi.fn().mockResolvedValue([
          { eventId: 'e1', type: 'po.approved', orderId: 'ord-1', hotelOrgId: 'h1', supplierOrgId: 's1', carrierOrgId: null, actorRole: 'HOTEL', occurredAt: new Date('2026-11-28T10:00:00Z'), payload: {} },
        ]),
      },
      order: { findMany: vi.fn().mockResolvedValue([{ id: 'ord-1', status: 'APPROVED', tenantId: 'h1' }]) },
      alertEscalation: { findFirst: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'ae1' }) },
    };
    tx.$transaction = vi.fn(async (fn: any) => fn(tx));
    const result = await runDeadlineSweeper(tx, { now });
    expect(result.scanned).toBeGreaterThan(0);
    expect(result.escalationsCreated).toBeGreaterThan(0);
    expect(tx.alertEscalation.create).toHaveBeenCalled();
  });

  it('is idempotent on repeat run for same order/step/deadline window', async () => {
    process.env.HV_ALERT_SWEEPER_ENABLED = 'true';
    const { runDeadlineSweeper } = await import('@/lib/alerts/deadline-sweeper');
    const now = new Date('2026-11-28T12:00:00Z');
    const existing = { id: 'ae1', orderId: 'ord-1', eventType: 'po.approved', windowKey: 'po.approved:ord-1:2026-11-28T11:00:00.000Z' };
    const tx: any = {
      contractEvent: { findMany: vi.fn().mockResolvedValue([{ eventId: 'e1', type: 'po.approved', orderId: 'ord-1', hotelOrgId: 'h1', supplierOrgId: 's1', carrierOrgId: null, actorRole: 'HOTEL', occurredAt: new Date('2026-11-28T10:00:00Z'), payload: {} }]) },
      order: { findMany: vi.fn().mockResolvedValue([{ id: 'ord-1', status: 'APPROVED', tenantId: 'h1' }]) },
      alertEscalation: { findFirst: vi.fn().mockResolvedValue(existing), create: vi.fn().mockResolvedValue({ id: 'ae2' }) },
    };
    tx.$transaction = vi.fn(async (fn: any) => fn(tx));
    const result = await runDeadlineSweeper(tx, { now });
    expect(result.escalationsCreated).toBe(0);
    expect(tx.alertEscalation.create).not.toHaveBeenCalled();
  });
});
