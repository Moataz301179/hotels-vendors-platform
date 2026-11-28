import { afterEach, describe, expect, it, vi } from 'vitest';
import { startDeadlineSweeperScheduler, stopDeadlineSweeperScheduler, getSweeperSchedulerState } from '@/lib/alerts/sweeper-scheduler';

const prev = { ...process.env };
afterEach(() => {
  stopDeadlineSweeperScheduler();
  process.env.HV_ALERT_SWEEPER_ENABLED = prev.HV_ALERT_SWEEPER_ENABLED;
  process.env.NODE_ENV = prev.NODE_ENV;
});

describe('OC deadline sweeper scheduler', () => {
  it('does nothing when flag is off', () => {
    process.env.NODE_ENV = 'development';
    process.env.HV_ALERT_SWEEPER_ENABLED = 'false';
    const res = startDeadlineSweeperScheduler({});
    expect(res.started).toBe(false);
    expect(res.reason).toBe('flag_off');
    expect(getSweeperSchedulerState().timer).toBeNull();
  });

  it('starts when flag is on in non-production and is idempotent to start', () => {
    process.env.NODE_ENV = 'development';
    process.env.HV_ALERT_SWEEPER_ENABLED = 'true';
    const db = {};
    const a = startDeadlineSweeperScheduler(db, { intervalMs: 15 * 60 * 1000 });
    const b = startDeadlineSweeperScheduler(db, { intervalMs: 15 * 60 * 1000 });
    expect(a.started).toBe(true);
    expect(b.started).toBe(false);
    stopDeadlineSweeperScheduler();
  });
});
